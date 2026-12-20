import type { Forecast, Prediction } from '../prediction';
import { checkReminderSetting, planReminders, type ReminderInput, type ReminderSetting } from '../reminders';

const on = (kind: ReminderSetting['kind'], hour: number | null = 9): ReminderSetting => ({ kind, enabled: true, hour, minute: 0 });
const ready = (p: Partial<Prediction>): Forecast => ({
  kind: 'ready',
  prediction: { rangeStart: '2027-01-08', rangeEnd: '2027-01-18', status: 'before', ...p } as Prediction,
});
const base: ReminderInput = {
  settings: [],
  forecast: { kind: 'noData' },
  makeupLeft: 0,
  ramadan: [{ hijriYear: 1448, start: '2027-02-08', end: '2027-03-08' }],
  today: '2026-12-20',
  nowMinutes: 10 * 60,
};

describe('planReminders', () => {
  it('backup: on the due day, or the next possible time if missed', () => {
    const settings = [on('backup')];
    expect(planReminders({ ...base, settings, backupDue: '2026-12-27' })).toEqual([{ kind: 'backup', date: '2026-12-27', hour: 9, minute: 0 }]);
    expect(planReminders({ ...base, settings, backupDue: '2026-11-01' })).toEqual([{ kind: 'backup', date: '2026-12-21', hour: 9, minute: 0 }]);
    expect(planReminders({ ...base, settings, backupDue: null })).toEqual([]);
  });

  it('period soon: 2 days before the range starts', () => {
    expect(planReminders({ ...base, settings: [on('periodSoon')], forecast: ready({}) })).toEqual([
      { kind: 'periodSoon', date: '2027-01-06', hour: 9, minute: 0 },
    ]);
  });

  it('period late: once, 3 days after the range ends', () => {
    expect(planReminders({ ...base, settings: [on('periodLate')], forecast: ready({}) })).toEqual([]); // 21 Jan is past the 30-day plan
    const soon = ready({ rangeStart: '2026-12-10', rangeEnd: '2026-12-20', status: 'inRange' });
    expect(planReminders({ ...base, settings: [on('periodLate')], forecast: soon })).toEqual([
      { kind: 'periodLate', date: '2026-12-23', hour: 9, minute: 0 },
    ]);
  });

  it('no period reminders during a pregnancy pause', () => {
    const settings = [on('periodSoon'), on('periodLate')];
    expect(planReminders({ ...base, settings, forecast: { kind: 'paused', since: '2026-10-01' } })).toEqual([]);
  });

  it('make-up days: 60 days before the next Ramadan, only if days are left', () => {
    const input = { ...base, settings: [on('makeupLeft')], today: '2026-12-01' };
    expect(planReminders(input)).toEqual([]);
    expect(planReminders({ ...input, makeupLeft: 3 })).toEqual([{ kind: 'makeupLeft', date: '2026-12-10', hour: 9, minute: 0 }]);
  });

  it('daily log: every day for 30 days, skipping a time already passed today', () => {
    const daily = planReminders({ ...base, settings: [on('dailyLog', 21)] });
    expect(daily).toHaveLength(30);
    expect(daily[0].date).toBe('2026-12-20');
    expect(planReminders({ ...base, settings: [on('dailyLog', 8)] })[0].date).toBe('2026-12-21');
  });

  it('daily log stays off until she picks a time, and off settings plan nothing', () => {
    expect(planReminders({ ...base, settings: [on('dailyLog', null)] })).toEqual([]);
    expect(planReminders({ ...base, settings: [{ ...on('periodSoon'), enabled: false }], forecast: ready({}) })).toEqual([]);
  });

  it('at most 2 a day: the daily log gives way', () => {
    const forecast = ready({ rangeStart: '2026-12-25', rangeEnd: '2026-12-20', status: 'before' });
    // periodSoon on 23 Dec, periodLate on 23 Dec, and the daily log on 23 Dec too.
    const plan = planReminders({ ...base, forecast, settings: [on('dailyLog', 21), on('periodSoon'), on('periodLate')] });
    expect(plan.filter((p) => p.date === '2026-12-23').map((p) => p.kind)).toEqual(['periodLate', 'periodSoon']);
    expect(plan.filter((p) => p.date === '2026-12-24').map((p) => p.kind)).toEqual(['dailyLog']);
  });
});

describe('checkReminderSetting', () => {
  it('needs a valid time, and a time before it can be on', () => {
    expect(checkReminderSetting(on('dailyLog', 21))).toBeNull();
    expect(checkReminderSetting(on('dailyLog', null))).toBe('timeNeeded');
    expect(checkReminderSetting(on('dailyLog', 24))).toBe('timeInvalid');
    expect(checkReminderSetting({ ...on('dailyLog', 9), minute: 60 })).toBe('timeInvalid');
  });
});
