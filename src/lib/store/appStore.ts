import { createStore } from 'zustand/vanilla';

import {
  appSettingsRepository,
  dailyLogRepository,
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
import type { IsoDate } from '@/lib/rules/dates';
import { checkDailyLog, isEmptyLog, tidyLog, type DailyLog, type DailyLogProblem } from '@/lib/rules/dailyLog';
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

  // Actions: the only way screens change data.
  load: () => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
  setLockEnabled: (enabled: boolean) => Promise<void>;
  setAgeGroup: (group: AgeGroup) => Promise<boolean>;
  completeOnboarding: (answers: FirstAnswers, today: IsoDate) => Promise<boolean>;
  addPeriod: (dates: PeriodDates, today: IsoDate) => Promise<PeriodResult>;
  updatePeriod: (id: number, dates: PeriodDates, today: IsoDate) => Promise<PeriodResult>;
  deletePeriod: (id: number) => Promise<boolean>;
  // Saving a day with nothing in it clears the day.
  saveDailyLog: (log: DailyLog, today: IsoDate) => Promise<DailyLogResult>;
  clearDailyLog: (date: IsoDate) => Promise<boolean>;
  startPause: (start: IsoDate, today: IsoDate) => Promise<PauseResult>;
  endPause: (id: number, end: IsoDate, today: IsoDate) => Promise<PauseResult>;
  deletePause: (id: number) => Promise<boolean>;
  clearSaveError: () => void;
};

// problems: dates the rules refuse (nothing saved). saved=false with no problems: the phone could not save.
export type PeriodResult = { saved: boolean; problems: PeriodProblem[] };
export type PauseResult = { saved: boolean; problems: PauseProblem[] };
export type DailyLogResult = { saved: boolean; problems: DailyLogProblem[] };

export type StoreDeps = { openDb: () => Promise<SqlDb>; now?: Clock };

// The database is the source of truth. The store keeps a copy for the screens
// and changes it only after the database has saved.
export function createAppStore({ openDb, now = systemClock }: StoreDeps) {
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

    return {
      status: 'idle',
      loadError: null,
      saveError: null,
      profile: null,
      settings: null,
      periods: [],
      dailyLogs: [],
      pauses: [],

      load: async () => {
        if (get().status === 'loading') return;
        set({ status: 'loading', loadError: null });
        try {
          const db = await openDb();
          const [profile, settings, periods, dailyLogs, pauses] = await Promise.all([
            profileRepository.get(db),
            appSettingsRepository.get(db),
            periodRepository.list(db),
            dailyLogRepository.list(db),
            pauseRepository.list(db),
          ]);
          set({ status: 'ready', profile, settings, periods, dailyLogs, pauses });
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

      clearSaveError: () => set({ saveError: null }),
    };
  });
}

export type AppStore = ReturnType<typeof createAppStore>;
