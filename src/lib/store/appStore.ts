import { createStore } from 'zustand/vanilla';

import {
  adviceRepository,
  aiRepository,
  backupRepository,
  eraseAll,
  latestVersion,
  reminderRepository,
  appSettingsRepository,
  dailyLogRepository,
  makeupRepository,
  NewerDataError,
  OpenElsewhereError,
  pauseRepository,
  type Pause,
  periodRepository,
  type Period,
  profileRepository,
  systemClock,
  type AppSettings,
  type Clock,
  type Profile,
  type SqlDb,
} from '@/lib/db';
import type { Language } from '@/lib/i18n/languages';
import type { AdviceId, AdviceShown } from '@/lib/rules/advice';
import { afterQuestion, checkQuestion, hasAgreed, questionsLeft, type AiAgreement, type AiMessage, type AiUsage, type QuestionProblem } from '@/lib/rules/ai';
import { aiAgreementVersion } from '@/lib/rules/limits';
import { AiError, type AiService } from '@/lib/services/aiTypes';
import { BackupError, type BackupPayload } from '@/lib/rules/backupFile';
import type { IsoDate } from '@/lib/rules/dates';
import { checkReminderSetting, type ReminderKind, type ReminderProblem, type ReminderSetting } from '@/lib/rules/reminders';
import { checkDailyLog, isEmptyLog, tidyLog, type DailyLog, type DailyLogProblem } from '@/lib/rules/dailyLog';
import {
  checkMakeupDay,
  checkYear,
  emptyYear,
  makeupSummary,
  yearForNextMakeup,
  type MakeupDay,
  type MakeupProblem,
  type RamadanYear,
  type YearProblem,
} from '@/lib/rules/makeup';
import { ramadanDates } from '@/lib/rules/ramadanDates';
import { checkPause, type PauseDates, type PauseProblem } from '@/lib/rules/pause';
import { checkPeriod, type PeriodDates, type PeriodProblem } from '@/lib/rules/periods';
import { canUseApp, checkFirstAnswers, type AgeGroup, type FirstAnswers } from '@/lib/rules/onboarding';

// What screens can show. Error texts are translation keys, never health data.
export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';
export type ErrorKey = 'errors.loadFailed' | 'errors.newerData' | 'errors.openElsewhere' | 'errors.saveFailed';

export type AppState = {
  status: LoadStatus;
  loadError: ErrorKey | null;
  saveError: ErrorKey | null;
  profile: Profile | null;
  settings: AppSettings | null;
  periods: Period[]; // newest first
  dailyLogs: DailyLog[]; // newest first, only days with something logged
  pauses: Pause[]; // pregnancy pauses, newest first
  ramadanYears: RamadanYear[]; // only years she changed something for
  makeupDays: MakeupDay[]; // newest first
  adviceShown: AdviceShown[]; // the last day each health advice was shown
  reminderSettings: ReminderSetting[];
  aiMessages: AiMessage[]; // newest first
  aiAgreement: AiAgreement | null;
  aiUsage: AiUsage;

  // Actions: the only way screens change data.
  load: () => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
  setLockEnabled: (enabled: boolean) => Promise<void>;
  setAgeGroup: (group: AgeGroup) => Promise<boolean>;
  completeOnboarding: (answers: FirstAnswers, today: IsoDate) => Promise<boolean>;
  addPeriod: (dates: PeriodDates, today: IsoDate) => Promise<PeriodResult>;
  updatePeriod: (id: number, dates: PeriodDates, today: IsoDate) => Promise<PeriodResult>;
  deletePeriod: (id: number) => Promise<boolean>;
  // Deletes every period and her first answer about the last period. Symptoms, pauses and make-up days stay.
  deleteAllPeriods: () => Promise<boolean>;
  // Saving a day with nothing in it clears the day.
  saveDailyLog: (log: DailyLog, today: IsoDate) => Promise<DailyLogResult>;
  clearDailyLog: (date: IsoDate) => Promise<boolean>;
  startPause: (start: IsoDate, today: IsoDate) => Promise<PauseResult>;
  endPause: (id: number, end: IsoDate, today: IsoDate) => Promise<PauseResult>;
  deletePause: (id: number) => Promise<boolean>;
  // Saves her changes to one Ramadan (answers, moved dates, her numbers).
  saveRamadanYear: (hijriYear: number, change: (y: RamadanYear) => RamadanYear) => Promise<YearResult>;
  // "I made up a day": pays back the oldest year first. Never below zero.
  addMakeupDay: (date: IsoDate, today: IsoDate) => Promise<MakeupResult>;
  undoMakeupDay: (id: number) => Promise<boolean>;
  markAdviceShown: (ids: readonly AdviceId[], today: IsoDate) => Promise<boolean>;
  saveReminderSetting: (kind: ReminderKind, change: Partial<Omit<ReminderSetting, 'kind'>>) => Promise<ReminderResult>;
  // She has read that reminder text shows on a locked phone.
  markReminderNoticeSeen: () => Promise<boolean>;
  // Her whole record, for a backup file. Changes nothing.
  backupPayload: () => Promise<BackupPayload>;
  markBackupSaved: (today: IsoDate) => Promise<boolean>;
  // Replaces her record with a backup, all or nothing. Throws BackupError('newer') for a newer app's file.
  restoreBackup: (payload: BackupPayload) => Promise<boolean>;
  // Deletes her whole record. The app goes back to the welcome screen.
  eraseAllData: () => Promise<boolean>;
  agreeToAi: () => Promise<boolean>;
  // Sends only the question she typed. Nothing from her record is added.
  askAi: (question: string, language: 'ar' | 'en', today: IsoDate) => Promise<AskResult>;
  deleteAiHistory: () => Promise<boolean>;
  clearSaveError: () => void;
};

// problems: dates the rules refuse (nothing saved). saved=false with no problems: the phone could not save.
export type PeriodResult = { saved: boolean; problems: PeriodProblem[] };
export type PauseResult = { saved: boolean; problems: PauseProblem[] };
export type YearResult = { saved: boolean; problems: YearProblem[] };
export type MakeupResult = { saved: boolean; problems: MakeupProblem[] };
export type DailyLogResult = { saved: boolean; problems: DailyLogProblem[] };
export type ReminderResult = { saved: boolean; problems: ReminderProblem[] };

export type AskResult =
  | { status: 'answered' }
  | { status: 'problem'; problem: QuestionProblem }
  | { status: 'notAgreed' | 'limit' | 'offline' | 'failed' | 'saveFailed' };

const noAiService: AiService = { ask: async () => { throw new AiError('failed'); } };

export type StoreDeps = { openDb: () => Promise<SqlDb>; now?: Clock; ai?: AiService };

// The database is the source of truth. The store keeps a copy for the screens
// and changes it only after the database has saved.
export function createAppStore({ openDb, now = systemClock, ai = noAiService }: StoreDeps) {
  return createStore<AppState>()((set, get) => {
    async function save(task: (db: SqlDb) => Promise<Partial<AppState>>): Promise<boolean> {
      try {
        const db = await openDb();
        set({ ...(await task(db)), saveError: null });
        return true;
      } catch {
        set({ saveError: 'errors.saveFailed' });
        return false;
      }
    }

    async function readAll(db: SqlDb) {
      const [profile, settings, periods, dailyLogs, pauses, ramadanYears, makeupDays, adviceShown, reminderSettings, aiMessages, aiAgreement, aiUsage] = await Promise.all([
        profileRepository.get(db),
        appSettingsRepository.get(db),
        periodRepository.list(db),
        dailyLogRepository.list(db),
        pauseRepository.list(db),
        makeupRepository.listYears(db),
        makeupRepository.listDays(db),
        adviceRepository.list(db),
        reminderRepository.list(db),
        aiRepository.listMessages(db),
        aiRepository.agreement(db),
        aiRepository.usage(db),
      ]);
      return { profile, settings, periods, dailyLogs, pauses, ramadanYears, makeupDays, adviceShown, reminderSettings, aiMessages, aiAgreement, aiUsage };
    }

    return {
      status: 'idle',
      loadError: null,
      saveError: null,
      profile: null,
      settings: null,
      periods: [],
      dailyLogs: [],
      pauses: [],
      ramadanYears: [],
      makeupDays: [],
      adviceShown: [],
      reminderSettings: [],
      aiMessages: [],
      aiAgreement: null,
      aiUsage: { day: null, count: 0 },

      load: async () => {
        if (get().status === 'loading') return;
        set({ status: 'loading', loadError: null });
        try {
          set({ status: 'ready', ...(await readAll(await openDb())) });
        } catch (error) {
          set({
            status: 'error',
            loadError:
              error instanceof NewerDataError
                ? 'errors.newerData'
                : error instanceof OpenElsewhereError
                  ? 'errors.openElsewhere'
                  : 'errors.loadFailed',
          });
        }
      },

      setLanguage: async (language) => {
        await save(async (db) => ({ profile: await profileRepository.update(db, { language }, now) }));
      },

      setLockEnabled: async (enabled) => {
        await save(async (db) => ({ settings: await appSettingsRepository.update(db, { lockEnabled: enabled }, now) }));
      },

      // Under 13 is never saved: the app stops before anything is stored.
      setAgeGroup: async (group) => {
        if (!canUseApp(group)) return false;
        return save(async (db) => ({ profile: await profileRepository.update(db, { ageGroup: group }, now) }));
      },

      completeOnboarding: async (answers, today) => {
        const profile = get().profile;
        if (!profile?.ageGroup || !canUseApp(profile.ageGroup)) return false;
        if (checkFirstAnswers(answers, today).length > 0) return false;
        return save(async (db) => ({
          profile: await profileRepository.update(db, { ...answers, onboardedAt: now() }, now),
        }));
      },

      addPeriod: async (dates, today) => {
        const problems = checkPeriod(dates, get().periods, today);
        if (problems.length > 0) return { saved: false, problems };
        const saved = await save(async (db) => {
          await periodRepository.add(db, dates, now);
          return { periods: await periodRepository.list(db) };
        });
        return { saved, problems: [] };
      },

      updatePeriod: async (id, dates, today) => {
        const problems = checkPeriod(dates, get().periods, today, id);
        if (problems.length > 0) return { saved: false, problems };
        const saved = await save(async (db) => {
          await periodRepository.update(db, id, dates, now);
          return { periods: await periodRepository.list(db) };
        });
        return { saved, problems: [] };
      },

      deletePeriod: (id) =>
        save(async (db) => {
          await periodRepository.remove(db, id);
          return { periods: await periodRepository.list(db) };
        }),

      deleteAllPeriods: () =>
        save(async (db) => {
          await periodRepository.removeAll(db);
          const profile = await profileRepository.update(db, { lastPeriodStart: null }, now);
          return { periods: await periodRepository.list(db), profile };
        }),

      saveDailyLog: async (log, today) => {
        const problems = checkDailyLog(log, today);
        if (problems.length > 0) return { saved: false, problems };
        const tidy = tidyLog(log);
        const saved = await save(async (db) => {
          if (isEmptyLog(tidy)) await dailyLogRepository.remove(db, tidy.date);
          else await dailyLogRepository.save(db, tidy, now);
          return { dailyLogs: await dailyLogRepository.list(db) };
        });
        return { saved, problems: [] };
      },

      clearDailyLog: (date) =>
        save(async (db) => {
          await dailyLogRepository.remove(db, date);
          return { dailyLogs: await dailyLogRepository.list(db) };
        }),

      startPause: async (start, today) => {
        const dates: PauseDates = { start, end: null };
        const problems = checkPause(dates, get().pauses, today);
        if (problems.length > 0) return { saved: false, problems };
        const saved = await save(async (db) => {
          await pauseRepository.add(db, dates, now);
          return { pauses: await pauseRepository.list(db) };
        });
        return { saved, problems: [] };
      },

      endPause: async (id, end, today) => {
        const pause = get().pauses.find((p) => p.id === id);
        if (!pause) return { saved: false, problems: ['dateInvalid'] };
        const dates: PauseDates = { start: pause.start, end };
        const problems = checkPause(dates, get().pauses, today, id);
        if (problems.length > 0) return { saved: false, problems };
        const saved = await save(async (db) => {
          await pauseRepository.update(db, id, dates, now);
          return { pauses: await pauseRepository.list(db) };
        });
        return { saved, problems: [] };
      },

      deletePause: (id) =>
        save(async (db) => {
          await pauseRepository.remove(db, id);
          return { pauses: await pauseRepository.list(db) };
        }),

      saveRamadanYear: async (hijriYear, change) => {
        const current = get().ramadanYears.find((y) => y.hijriYear === hijriYear) ?? emptyYear(hijriYear);
        const next = { ...change(current), hijriYear };
        const problems = checkYear(next);
        if (problems.length > 0) return { saved: false, problems };
        const saved = await save(async (db) => {
          await makeupRepository.saveYear(db, next, now);
          return { ramadanYears: await makeupRepository.listYears(db) };
        });
        return { saved, problems: [] };
      },

      addMakeupDay: async (date, today) => {
        const { ramadanYears, makeupDays, periods } = get();
        const summary = makeupSummary({ calendar: ramadanDates, years: ramadanYears, makeupDays, periods, today });
        const problems = checkMakeupDay(date, today, summary, makeupDays);
        const year = yearForNextMakeup(summary);
        if (problems.length > 0 || year === null) return { saved: false, problems };
        const saved = await save(async (db) => {
          await makeupRepository.addDay(db, year, date, now);
          return { makeupDays: await makeupRepository.listDays(db) };
        });
        return { saved, problems: [] };
      },

      undoMakeupDay: (id) =>
        save(async (db) => {
          await makeupRepository.removeDay(db, id);
          return { makeupDays: await makeupRepository.listDays(db) };
        }),

      markAdviceShown: (ids, today) =>
        save(async (db) => {
          await adviceRepository.markShown(db, ids, today);
          return { adviceShown: await adviceRepository.list(db) };
        }),

      saveReminderSetting: async (kind, change) => {
        const current = get().reminderSettings.find((r) => r.kind === kind);
        if (!current) return { saved: false, problems: [] };
        const next = { ...current, ...change, kind };
        const problem = checkReminderSetting(next);
        if (problem) return { saved: false, problems: [problem] };
        const saved = await save(async (db) => {
          await reminderRepository.save(db, next);
          return { reminderSettings: await reminderRepository.list(db) };
        });
        return { saved, problems: [] };
      },

      markReminderNoticeSeen: () =>
        save(async (db) => ({ settings: await appSettingsRepository.update(db, { reminderNoticeSeen: true }, now) })),

      backupPayload: async () => {
        const db = await openDb();
        return { dataVersion: latestVersion, createdAt: now(), tables: await backupRepository.exportAll(db) };
      },

      markBackupSaved: (today) =>
        save(async (db) => ({ settings: await appSettingsRepository.update(db, { lastBackupDate: today }, now) })),

      restoreBackup: async (payload) => {
        if (payload.dataVersion > latestVersion) throw new BackupError('newer');
        return save(async (db) => {
          await backupRepository.replaceAll(db, payload.tables);
          return readAll(db);
        });
      },

      eraseAllData: () =>
        save(async (db) => {
          await eraseAll(db, now);
          return readAll(db);
        }),

      agreeToAi: () =>
        save(async (db) => {
          await aiRepository.agree(db, aiAgreementVersion, now);
          return { aiAgreement: await aiRepository.agreement(db) };
        }),

      askAi: async (question, language, today) => {
        const text = question.trim();
        const problem = checkQuestion(text);
        if (problem) return { status: 'problem', problem };
        if (!hasAgreed(get().aiAgreement)) return { status: 'notAgreed' };
        if (questionsLeft(get().aiUsage, today) === 0) return { status: 'limit' };
        let reply;
        try {
          reply = await ai.ask({ question: text, language });
        } catch (error) {
          return { status: error instanceof AiError && error.reason === 'offline' ? 'offline' : 'failed' };
        }
        const usage = afterQuestion(get().aiUsage, today);
        const saved = await save(async (db) => {
          await aiRepository.saveAnswer(db, { askedAt: now(), question: text, answer: reply.answer, sources: reply.sources }, usage);
          return { aiMessages: await aiRepository.listMessages(db), aiUsage: await aiRepository.usage(db) };
        });
        return saved ? { status: 'answered' } : { status: 'saveFailed' };
      },

      deleteAiHistory: () =>
        save(async (db) => {
          await aiRepository.deleteHistory(db);
          return { aiMessages: [] };
        }),

      clearSaveError: () => set({ saveError: null }),
    };
  });
}

export type AppStore = ReturnType<typeof createAppStore>;
