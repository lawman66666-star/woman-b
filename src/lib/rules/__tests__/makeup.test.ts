import {
  checkMakeupDay,
  checkYear,
  emptyYear,
  makeupSummary,
  parseAnswers,
  ramadanRange,
  suggestDays,
  totals,
  yearForNextMakeup,
  type MakeupDay,
  type RamadanYear,
} from '../makeup';
import { ramadanDates } from '../ramadanDates';

// Ramadan 1447: day 1 = 18 Feb 2026, day 30 = 19 Mar 2026.
const r1447 = { start: '2026-02-18', end: '2026-03-19' };
const day = (n: number) => {
  const d = new Date(Date.UTC(2026, 1, 17 + n));
  return d.toISOString().slice(0, 10);
};
const today = '2026-12-20';

describe('suggestDays (PRD table)', () => {
  it('plan example: Ramadan day 10 to 16, started before Maghrib, ended after Fajr, gives 7', () => {
    const periods = [{ start: day(10), end: day(16) }];
    const s = suggestDays(r1447, periods, { [day(10)]: { start: 'yes', end: 'no' } }, today);
    expect(s.days).toBe(7);
    expect(s.longBleeding).toBe(false);
  });

  it('first day: "no" or "not sure" does not count it, and no answer does not count it', () => {
    const periods = [{ start: day(10), end: day(16) }];
    expect(suggestDays(r1447, periods, { [day(10)]: { start: 'no', end: 'no' } }, today).days).toBe(6);
    expect(suggestDays(r1447, periods, { [day(10)]: { start: 'notSure', end: 'no' } }, today).days).toBe(6);
    expect(suggestDays(r1447, periods, {}, today).days).toBe(6);
  });

  it('last day: ended before Fajr does not count it', () => {
    const periods = [{ start: day(10), end: day(16) }];
    expect(suggestDays(r1447, periods, { [day(10)]: { start: 'yes', end: 'yes' } }, today).days).toBe(6);
  });

  it('asks both questions with their dates', () => {
    const s = suggestDays(r1447, [{ start: day(10), end: day(16) }], { [day(10)]: { start: 'yes' } }, today);
    expect(s.questions).toEqual([
      { periodStart: day(10), kind: 'start', date: day(10), answer: 'yes' },
      { periodStart: day(10), kind: 'end', date: day(16), answer: null },
    ]);
  });

  it('a period that began before Ramadan: no first-day question, every Ramadan day counts', () => {
    const s = suggestDays(r1447, [{ start: '2026-02-15', end: day(3) }], {}, today);
    expect(s.days).toBe(3);
    expect(s.questions.map((q) => q.kind)).toEqual(['end']);
  });

  it('a period that runs past Ramadan: no last-day question', () => {
    const s = suggestDays(r1447, [{ start: day(28), end: '2026-03-23' }], { [day(28)]: { start: 'yes' } }, today);
    expect(s.days).toBe(3);
    expect(s.questions.map((q) => q.kind)).toEqual(['start']);
  });

  it('bleeding more than 10 days stops adding days and asks her to check', () => {
    const s = suggestDays(r1447, [{ start: day(5), end: day(16) }], { [day(5)]: { start: 'yes' } }, today);
    expect(s.days).toBe(10);
    expect(s.longBleeding).toBe(true);
  });

  it('periods outside Ramadan count nothing', () => {
    expect(suggestDays(r1447, [{ start: '2026-04-01', end: '2026-04-05' }], {}, today)).toEqual({
      days: 0,
      questions: [],
      longBleeding: false,
    });
  });

  it('a period still going counts up to today', () => {
    const s = suggestDays(r1447, [{ start: day(10), end: null }], { [day(10)]: { start: 'yes' } }, day(12));
    expect(s.days).toBe(3);
  });

  it('counts two periods in one Ramadan', () => {
    const periods = [
      { start: day(1), end: day(3) },
      { start: day(25), end: day(27) },
    ];
    const answers = { [day(1)]: { start: 'yes' as const }, [day(25)]: { start: 'yes' as const } };
    expect(suggestDays(r1447, periods, answers, today).days).toBe(6);
  });
});

describe('ramadanRange', () => {
  it('moves the start or end by one day', () => {
    const y = { ...emptyYear(1447), startShift: 1, endShift: -1 };
    expect(ramadanRange(ramadanDates[2], y)).toEqual({ start: '2026-02-19', end: '2026-03-18' });
  });
});

describe('makeupSummary', () => {
  const periods = [{ start: day(10), end: day(16) }];
  const year1447: RamadanYear = { ...emptyYear(1447), answers: { [day(10)]: { start: 'yes', end: 'no' } } };

  it('shows only Ramadans that started, and hides years before her log', () => {
    const s = makeupSummary({ calendar: ramadanDates, years: [], makeupDays: [], periods, today });
    expect(s.map((y) => y.year.hijriYear)).toEqual([1447]);
  });

  it('her confirmed number always wins, and manual days are added', () => {
    const y = { ...year1447, confirmedDays: 5, suggestedAtConfirm: 7, manualDays: 2 };
    const [s] = makeupSummary({ calendar: ramadanDates, years: [y], makeupDays: [], periods, today });
    expect(s.owed).toBe(7);
    expect(s.suggestionChanged).toBe(false);
  });

  it('a later log change shows a new suggestion but never changes her number', () => {
    const y = { ...year1447, confirmedDays: 7, suggestedAtConfirm: 7 };
    const longer = [{ start: day(10), end: day(18) }];
    const [s] = makeupSummary({ calendar: ramadanDates, years: [y], makeupDays: [], periods: longer, today });
    expect(s.suggestion.days).toBe(9);
    expect(s.owed).toBe(7);
    expect(s.suggestionChanged).toBe(true);
  });

  it('older years come first and are used up first', () => {
    const older: RamadanYear = { ...emptyYear(1440), manualDays: 2 };
    const done: MakeupDay[] = [{ id: 1, hijriYear: 1440, date: '2026-05-01' }];
    const s = makeupSummary({ calendar: ramadanDates, years: [year1447, older], makeupDays: done, periods, today });
    expect(s.map((y) => [y.year.hijriYear, y.left])).toEqual([
      [1440, 1],
      [1447, 7],
    ]);
    expect(yearForNextMakeup(s)).toBe(1440);
    expect(totals(s)).toEqual({ owed: 9, done: 1, left: 8 });
  });

  it('an older year set back to zero goes away', () => {
    const s = makeupSummary({ calendar: ramadanDates, years: [emptyYear(1440)], makeupDays: [], periods: [], today });
    expect(s.map((y) => y.year.hijriYear)).toEqual([1447]);
  });

  it('left never goes below zero', () => {
    const done: MakeupDay[] = [1, 2, 3].map((id) => ({ id, hijriYear: 1440, date: `2026-05-0${id}` }));
    const [s] = makeupSummary({
      calendar: ramadanDates,
      years: [{ ...emptyYear(1440), manualDays: 2 }],
      makeupDays: done,
      periods: [],
      today,
    });
    expect(s.left).toBe(0);
  });
});

describe('checkMakeupDay', () => {
  const summary = makeupSummary({
    calendar: ramadanDates,
    years: [{ ...emptyYear(1440), manualDays: 1 }],
    makeupDays: [],
    periods: [],
    today,
  });

  it('accepts a past day while days are left', () => {
    expect(checkMakeupDay('2026-12-01', today, summary, [])).toEqual([]);
  });

  it('refuses the future, a day logged twice, and nothing left', () => {
    expect(checkMakeupDay('2026-12-21', today, summary, [])).toEqual(['dateInFuture']);
    expect(checkMakeupDay('2026-12-01', today, summary, [{ id: 1, hijriYear: 1440, date: '2026-12-01' }])).toEqual([
      'alreadyLogged',
    ]);
    const none = makeupSummary({ calendar: ramadanDates, years: [], makeupDays: [], periods: [], today });
    expect(checkMakeupDay('2026-12-01', today, none, [])).toEqual(['nothingLeft']);
  });
});

describe('checkYear', () => {
  it('accepts whole numbers up to 30 days', () => {
    expect(checkYear({ ...emptyYear(1447), confirmedDays: 20, manualDays: 10 })).toEqual([]);
  });

  it('refuses more than one Ramadan, bad numbers and big moves', () => {
    expect(checkYear({ ...emptyYear(1447), confirmedDays: 25, manualDays: 6 })).toEqual(['moreThanRamadan']);
    expect(checkYear({ ...emptyYear(1447), manualDays: -1 })).toEqual(['numberInvalid']);
    expect(checkYear({ ...emptyYear(1447), manualDays: 1.5 })).toEqual(['numberInvalid']);
    expect(checkYear({ ...emptyYear(1447), startShift: 2 })).toEqual(['shiftInvalid']);
    expect(checkYear(emptyYear(99))).toEqual(['yearInvalid']);
  });
});

describe('parseAnswers', () => {
  it('keeps known answers and drops anything else', () => {
    expect(parseAnswers('{"2026-02-27":{"start":"yes","end":"maybe"},"bad":{"start":"yes"}}')).toEqual({
      '2026-02-27': { start: 'yes' },
    });
    expect(parseAnswers('not json')).toEqual({});
  });
});
