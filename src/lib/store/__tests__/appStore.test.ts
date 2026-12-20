/** @jest-environment node */
import { migrate, OpenElsewhereError, type SqlDb } from '@/lib/db';
import { createTestDb, fixedClock } from '@/lib/db/testing/sqljsDb';

import { AiError } from '@/lib/services/aiTypes';

import { createAppStore } from '../appStore';

async function readyDb() {
  const db = await createTestDb();
  await migrate(db, fixedClock());
  return db;
}

describe('app store', () => {
  it('loads her data and becomes ready', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    expect(store.getState().status).toBe('idle');
    await store.getState().load();
    expect(store.getState().status).toBe('ready');
    expect(store.getState().settings?.lockEnabled).toBe(false);
  });

  it('keeps a setting after the app is closed and opened again', async () => {
    const db = await readyDb();
    const first = createAppStore({ openDb: async () => db, now: fixedClock() });
    await first.getState().load();
    await first.getState().setLanguage('en');
    await first.getState().setLockEnabled(true);

    // A new store on the same database is like opening the app again.
    const reopened = createAppStore({ openDb: async () => db, now: fixedClock() });
    await reopened.getState().load();
    expect(reopened.getState().profile?.language).toBe('en');
    expect(reopened.getState().settings?.lockEnabled).toBe(true);
  });

  it('says the app is open in another window when the browser holds the file', async () => {
    const store = createAppStore({
      openDb: async () => {
        throw new OpenElsewhereError();
      },
    });
    await store.getState().load();
    expect(store.getState()).toMatchObject({ status: 'error', loadError: 'errors.openElsewhere' });
  });

  it('shows a calm error when the database cannot open, and can try again', async () => {
    const db = await readyDb();
    let fail = true;
    const store = createAppStore({
      openDb: async () => {
        if (fail) throw new Error('disk problem');
        return db;
      },
    });
    await store.getState().load();
    expect(store.getState()).toMatchObject({ status: 'error', loadError: 'errors.loadFailed' });
    fail = false;
    await store.getState().load();
    expect(store.getState().status).toBe('ready');
  });

  it('keeps the old value and reports when a save fails', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    const broken: SqlDb = { ...db, run: async () => Promise.reject(new Error('full')) };
    const failing = createAppStore({ openDb: async () => broken, now: fixedClock() });
    failing.setState({ status: 'ready', profile: store.getState().profile, settings: store.getState().settings });
    await failing.getState().setLanguage('en');
    expect(failing.getState().saveError).toBe('errors.saveFailed');
    expect(failing.getState().profile?.language).toBeNull();
  });
});

describe('first open', () => {
  async function loadedStore() {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    return { db, store };
  }

  it('never saves "under 13" and does not let her finish', async () => {
    const { store } = await loadedStore();
    expect(await store.getState().setAgeGroup('under13')).toBe(false);
    expect(store.getState().profile?.ageGroup).toBeNull();
    const done = await store.getState().completeOnboarding(
      { lastPeriodStart: null, cycleLength: null, periodLength: null },
      '2026-12-20',
    );
    expect(done).toBe(false);
    expect(store.getState().profile?.onboardedAt).toBeNull();
  });

  it('lets 13-17 finish with "I don\'t know" answers, and remembers it after reopening', async () => {
    const { db, store } = await loadedStore();
    expect(await store.getState().setAgeGroup('teen')).toBe(true);
    expect(
      await store.getState().completeOnboarding({ lastPeriodStart: '2026-12-01', cycleLength: null, periodLength: null }, '2026-12-20'),
    ).toBe(true);

    const reopened = createAppStore({ openDb: async () => db, now: fixedClock() });
    await reopened.getState().load();
    expect(reopened.getState().profile).toMatchObject({
      ageGroup: 'teen',
      lastPeriodStart: '2026-12-01',
      cycleLength: null,
      onboardedAt: '2026-12-20T10:00:00.000Z',
    });
  });

  it('refuses answers that break the rules', async () => {
    const { store } = await loadedStore();
    await store.getState().setAgeGroup('adult');
    const done = await store.getState().completeOnboarding(
      { lastPeriodStart: '2027-01-05', cycleLength: 28, periodLength: 5 },
      '2026-12-20',
    );
    expect(done).toBe(false);
  });
});

describe('periods', () => {
  const today = '2026-12-20';
  async function loadedStore() {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    return { db, store };
  }

  it('adds three periods, keeps them newest first, and remembers them after reopening', async () => {
    const { db, store } = await loadedStore();
    for (const start of ['2026-10-01', '2026-11-01', '2026-12-01']) {
      expect(await store.getState().addPeriod({ start, end: start.replace('-01', '-05') }, today)).toEqual({ saved: true, problems: [] });
    }
    const reopened = createAppStore({ openDb: async () => db, now: fixedClock() });
    await reopened.getState().load();
    expect(reopened.getState().periods.map((p) => p.start)).toEqual(['2026-12-01', '2026-11-01', '2026-10-01']);
  });

  it('refuses a future date and an overlap, and saves nothing', async () => {
    const { db, store } = await loadedStore();
    await store.getState().addPeriod({ start: '2026-12-01', end: '2026-12-05' }, today);
    expect(await store.getState().addPeriod({ start: '2026-12-25', end: null }, today)).toEqual({ saved: false, problems: ['startInFuture'] });
    expect(await store.getState().addPeriod({ start: '2026-12-04', end: '2026-12-08' }, today)).toEqual({ saved: false, problems: ['overlaps'] });
    expect(await db.getAll('SELECT id FROM period')).toHaveLength(1);
  });

  it('marks an end, edits and deletes a period', async () => {
    const { store } = await loadedStore();
    await store.getState().addPeriod({ start: '2026-12-15', end: null }, today);
    const id = store.getState().periods[0].id;
    expect((await store.getState().updatePeriod(id, { start: '2026-12-15', end: '2026-12-19' }, today)).saved).toBe(true);
    expect(store.getState().periods[0].end).toBe('2026-12-19');
    expect(await store.getState().deletePeriod(id)).toBe(true);
    expect(store.getState().periods).toEqual([]);
  });

  it('the database itself refuses two open periods', async () => {
    const { db } = await loadedStore();
    await db.run("INSERT INTO period (start_date, end_date, created_at, updated_at) VALUES ('2026-11-01', NULL, 'x', 'x')");
    await expect(
      db.run("INSERT INTO period (start_date, end_date, created_at, updated_at) VALUES ('2026-12-01', NULL, 'x', 'x')"),
    ).rejects.toThrow();
  });

  it('saves a day, edits it, and clears it by saving it empty', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    const today = '2026-12-20';
    const base = { date: today, bleeding: null, pain: null, symptoms: [], mood: null, medicine: '', notes: '' };

    expect(await store.getState().saveDailyLog({ ...base, mood: 'calm' }, today)).toEqual({ saved: true, problems: [] });
    expect(store.getState().dailyLogs).toEqual([{ ...base, mood: 'calm' }]);

    await store.getState().saveDailyLog({ ...base, mood: 'happy', notes: '  walked  ' }, today);
    expect(store.getState().dailyLogs).toEqual([{ ...base, mood: 'happy', notes: 'walked' }]);

    await store.getState().saveDailyLog(base, today);
    expect(store.getState().dailyLogs).toEqual([]);
  });

  it('refuses a future day and saves nothing', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    const result = await store
      .getState()
      .saveDailyLog({ date: '2026-12-21', bleeding: 'light', pain: null, symptoms: [], mood: null, medicine: '', notes: '' }, '2026-12-20');
    expect(result).toEqual({ saved: false, problems: ['dateInFuture'] });
    expect(store.getState().dailyLogs).toEqual([]);
  });
});

describe('pregnancy pause in the store', () => {
  it('starts a pause, refuses a second one, and ends it', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    expect(await store.getState().startPause('2026-10-01', '2026-12-20')).toEqual({ saved: true, problems: [] });
    expect(await store.getState().startPause('2026-11-01', '2026-12-20')).toEqual({
      saved: false,
      problems: ['anotherStillOn'],
    });
    const id = store.getState().pauses[0].id;
    expect(await store.getState().endPause(id, '2026-12-20', '2026-12-20')).toEqual({ saved: true, problems: [] });
    expect(store.getState().pauses).toEqual([{ id, start: '2026-10-01', end: '2026-12-20' }]);
    expect(await store.getState().deletePause(id)).toBe(true);
    expect(store.getState().pauses).toEqual([]);
  });
});

describe('Ramadan make-up days in the store', () => {
  it('saves her numbers, pays back the oldest year first, and never goes below zero', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    const today = '2026-12-20';

    expect((await store.getState().saveRamadanYear(1440, (y) => ({ ...y, manualDays: 1 }))).saved).toBe(true);
    expect((await store.getState().saveRamadanYear(1447, (y) => ({ ...y, confirmedDays: 1 }))).saved).toBe(true);
    expect(await store.getState().saveRamadanYear(1447, (y) => ({ ...y, confirmedDays: 31 }))).toEqual({
      saved: false,
      problems: ['moreThanRamadan'],
    });

    expect((await store.getState().addMakeupDay('2026-12-01', today)).saved).toBe(true);
    expect(store.getState().makeupDays[0].hijriYear).toBe(1440);
    expect((await store.getState().addMakeupDay('2026-12-02', today)).saved).toBe(true);
    expect(store.getState().makeupDays[0].hijriYear).toBe(1447);
    expect(await store.getState().addMakeupDay('2026-12-03', today)).toEqual({ saved: false, problems: ['nothingLeft'] });

    // Undo, then the reopened app still has the rest.
    await store.getState().undoMakeupDay(store.getState().makeupDays[0].id);
    const reopened = createAppStore({ openDb: async () => db, now: fixedClock() });
    await reopened.getState().load();
    expect(reopened.getState().makeupDays.map((d) => d.date)).toEqual(['2026-12-01']);
    expect(reopened.getState().ramadanYears.map((y) => [y.hijriYear, y.confirmedDays, y.manualDays])).toEqual([
      [1440, null, 1],
      [1447, 1, 0],
    ]);
  });
});

describe('health advice in the store', () => {
  it('remembers the day an advice was shown, after the app is opened again', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    await store.getState().markAdviceShown(['longBleeding'], '2026-12-20');
    await store.getState().markAdviceShown(['longBleeding'], '2027-01-25');

    const reopened = createAppStore({ openDb: async () => db, now: fixedClock() });
    await reopened.getState().load();
    expect(reopened.getState().adviceShown).toEqual([{ id: 'longBleeding', date: '2027-01-25' }]);
  });
});

describe('reminders in the store', () => {
  it('starts with the PRD defaults, and keeps her changes after the app opens again', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    expect(store.getState().reminderSettings.map((r) => [r.kind, r.enabled])).toEqual([
      ['periodLate', true],
      ['periodSoon', true],
      ['makeupLeft', true],
      ['dailyLog', false],
      ['backup', true], // PRD: monthly backup reminder is on
    ]);
    expect(store.getState().settings?.reminderNoticeSeen).toBe(false);

    expect(await store.getState().saveReminderSetting('dailyLog', { enabled: true })).toEqual({ saved: false, problems: ['timeNeeded'] });
    expect(await store.getState().saveReminderSetting('dailyLog', { enabled: true, hour: 21, minute: 30 })).toEqual({ saved: true, problems: [] });
    expect(await store.getState().saveReminderSetting('periodSoon', { enabled: false })).toEqual({ saved: true, problems: [] });
    await store.getState().markReminderNoticeSeen();

    const reopened = createAppStore({ openDb: async () => db, now: fixedClock() });
    await reopened.getState().load();
    expect(reopened.getState().reminderSettings.find((r) => r.kind === 'dailyLog')).toEqual({ kind: 'dailyLog', enabled: true, hour: 21, minute: 30 });
    expect(reopened.getState().reminderSettings.find((r) => r.kind === 'periodSoon')?.enabled).toBe(false);
    expect(reopened.getState().settings?.reminderNoticeSeen).toBe(true);
  });
});

describe('delete all periods', () => {
  it('deletes every period and the first answer, and keeps symptoms', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    await store.getState().addPeriod({ start: '2026-01-01', end: '2026-01-05' }, '2026-03-01');
    await store.getState().addPeriod({ start: '2026-01-29', end: '2026-02-02' }, '2026-03-01');
    await store.getState().saveDailyLog({ date: '2026-02-10', bleeding: null, pain: null, symptoms: [], mood: null, medicine: '', notes: 'test' }, '2026-03-01');
    expect(store.getState().dailyLogs).toHaveLength(1);

    expect(await store.getState().deleteAllPeriods()).toBe(true);
    const reopened = createAppStore({ openDb: async () => db, now: fixedClock() });
    await reopened.getState().load();
    expect(reopened.getState().periods).toEqual([]);
    expect(reopened.getState().profile?.lastPeriodStart).toBeNull();
    expect(reopened.getState().dailyLogs).toHaveLength(1);
  });
});

describe('backup and restore', () => {
  it('save a backup, delete all periods, restore: everything is back', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    await store.getState().addPeriod({ start: '2026-01-01', end: '2026-01-05' }, '2026-03-01');
    await store.getState().saveDailyLog({ date: '2026-01-02', bleeding: 'heavy', pain: null, symptoms: ['cramps'], mood: null, medicine: '', notes: 'n' }, '2026-03-01');
    await store.getState().setLockEnabled(true);
    const before = { periods: store.getState().periods, logs: store.getState().dailyLogs, profile: store.getState().profile };

    const payload = await store.getState().backupPayload();
    expect(payload.tables.app_setting).toBeUndefined(); // the lock belongs to this phone
    await store.getState().deleteAllPeriods();
    expect(store.getState().periods).toEqual([]);

    expect(await store.getState().restoreBackup(payload)).toBe(true);
    expect(store.getState().periods).toEqual(before.periods);
    expect(store.getState().dailyLogs).toEqual(before.logs);
    expect(store.getState().profile).toEqual(before.profile);
    expect(store.getState().settings?.lockEnabled).toBe(true); // not replaced
  });

  it('a broken backup changes nothing', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    await store.getState().addPeriod({ start: '2026-01-01', end: '2026-01-05' }, '2026-03-01');
    const payload = await store.getState().backupPayload();
    const broken = { ...payload, tables: { ...payload.tables, period: [{ id: 1, start_date: 'not a date' }] } };
    expect(await store.getState().restoreBackup(broken)).toBe(false);
    const reopened = createAppStore({ openDb: async () => db, now: fixedClock() });
    await reopened.getState().load();
    expect(reopened.getState().periods).toHaveLength(1);
    await expect(store.getState().restoreBackup({ ...payload, dataVersion: 999 })).rejects.toThrow();
  });
});

describe('delete all data', () => {
  it('deletes everything, and the app starts again from the welcome screen', async () => {
    const db = await readyDb();
    const store = createAppStore({ openDb: async () => db, now: fixedClock() });
    await store.getState().load();
    await store.getState().setAgeGroup('adult');
    await store.getState().completeOnboarding({ lastPeriodStart: '2026-01-01', cycleLength: null, periodLength: null }, '2026-03-01');
    await store.getState().addPeriod({ start: '2026-01-01', end: '2026-01-05' }, '2026-03-01');
    await store.getState().saveDailyLog({ date: '2026-01-02', bleeding: 'light', pain: null, symptoms: [], mood: null, medicine: '', notes: 'n' }, '2026-03-01');
    await store.getState().setLockEnabled(true);
    await store.getState().saveReminderSetting('periodSoon', { enabled: false });
    expect(store.getState().profile?.onboardedAt).not.toBeNull();

    expect(await store.getState().eraseAllData()).toBe(true);
    const reopened = createAppStore({ openDb: async () => db, now: fixedClock() });
    await reopened.getState().load();
    for (const s of [store.getState(), reopened.getState()]) {
      expect(s.profile?.onboardedAt).toBeNull();
      expect(s.periods).toEqual([]);
      expect(s.dailyLogs).toEqual([]);
      expect(s.settings?.lockEnabled).toBe(false);
      expect(s.reminderSettings.find((r) => r.kind === 'periodSoon')?.enabled).toBe(true); // back to the defaults
    }
  });
});

describe('AI helper', () => {
  const reply = { answer: 'test answer', sources: [{ title: 'WHO', url: 'https://www.who.int' }] };

  it('sends nothing before she agrees, then answers and keeps the history on the phone', async () => {
    const db = await readyDb();
    const sent: unknown[] = [];
    const store = createAppStore({ openDb: async () => db, now: fixedClock(), ai: { ask: async (r) => (sent.push(r), reply) } });
    await store.getState().load();
    expect(await store.getState().askAi('When should I see a doctor?', 'en', '2026-12-20')).toEqual({ status: 'notAgreed' });
    expect(sent).toEqual([]);

    expect(await store.getState().agreeToAi()).toBe(true);
    expect(await store.getState().askAi('  When should I see a doctor?  ', 'en', '2026-12-20')).toEqual({ status: 'answered' });
    expect(sent).toEqual([{ question: 'When should I see a doctor?', language: 'en' }]); // only her question
    expect(store.getState().aiMessages).toMatchObject([{ question: 'When should I see a doctor?', answer: 'test answer', sources: reply.sources }]);

    expect(await store.getState().deleteAiHistory()).toBe(true);
    const reopened = createAppStore({ openDb: async () => db, now: fixedClock() });
    await reopened.getState().load();
    expect(reopened.getState().aiMessages).toEqual([]);
    expect(reopened.getState().aiUsage).toEqual({ day: '2026-12-20', count: 1 }); // deleting does not reset the count
  });

  it('refuses question 21 in a day, and does not count offline tries', async () => {
    const db = await readyDb();
    let offline = false;
    const ai = { ask: async () => { if (offline) throw new AiError('offline'); return reply; } };
    const store = createAppStore({ openDb: async () => db, now: fixedClock(), ai });
    await store.getState().load();
    await store.getState().agreeToAi();
    offline = true;
    expect(await store.getState().askAi('question?', 'ar', '2026-12-20')).toEqual({ status: 'offline' });
    offline = false;
    for (let i = 0; i < 20; i++) expect((await store.getState().askAi(`question ${i}`, 'ar', '2026-12-20')).status).toBe('answered');
    expect(await store.getState().askAi('question 21', 'ar', '2026-12-20')).toEqual({ status: 'limit' });
    expect((await store.getState().askAi('next day', 'ar', '2026-12-21')).status).toBe('answered');
  });
});
