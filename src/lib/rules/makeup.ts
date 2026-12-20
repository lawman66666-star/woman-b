import { addDays, daysBetween, isIsoDate, type IsoDate } from './dates';
import { makeupMaxBleedingDays, ramadanMaxDays, ramadanShiftMax } from './limits';
import type { PeriodDates } from './periods';
import type { RamadanDates } from './ramadanDates';

// Ramadan make-up days counter (PRD). The app counts only: it gives no religious rulings.

// "Did it start before Maghrib?" yes / no / not sure. "Did it end before Fajr?" yes / no.
export const startAnswers = ['yes', 'no', 'notSure'] as const;
export const endAnswers = ['yes', 'no'] as const;
export type StartAnswer = (typeof startAnswers)[number];
export type EndAnswer = (typeof endAnswers)[number];
export type PeriodAnswers = { start?: StartAnswer; end?: EndAnswer };

// What she saved for one Ramadan. Answers are kept per period, by the period's first day.
export type RamadanYear = {
  hijriYear: number;
  startShift: number;
  endShift: number;
  answers: Record<IsoDate, PeriodAnswers>;
  confirmedDays: number | null; // her number; it always wins over the suggestion
  suggestedAtConfirm: number | null; // the suggestion when she confirmed, to notice later log changes
  manualDays: number; // days the log cannot know: after birth, illness, travel, spotting she chose to add
};

export type MakeupDay = { id: number; hijriYear: number; date: IsoDate };

export function emptyYear(hijriYear: number): RamadanYear {
  return { hijriYear, startShift: 0, endShift: 0, answers: {}, confirmedDays: null, suggestedAtConfirm: null, manualDays: 0 };
}

// Ramadan dates after her one-day moves.
export function ramadanRange(dates: RamadanDates, year: RamadanYear): { start: IsoDate; end: IsoDate } {
  return { start: addDays(dates.start, year.startShift), end: addDays(dates.end, year.endShift) };
}

// A question the screen asks about one period.
export type Question = { periodStart: IsoDate; kind: 'start' | 'end'; date: IsoDate; answer: StartAnswer | EndAnswer | null };
export type Suggestion = { days: number; questions: Question[]; longBleeding: boolean };

// Suggests the days owed from the log, by the PRD table:
// - a Ramadan day between the first and last day of a period counts 1;
// - first day: counts only if it started before Maghrib ("no" or "not sure" does not count);
// - last day: does not count if it ended before Fajr ("no" or no answer counts);
// - from day 11 of a period, no more days are added, and longBleeding asks her to check.
// Spotting outside a period is not a period, so it is never counted here.
export function suggestDays(
  range: { start: IsoDate; end: IsoDate },
  periods: readonly PeriodDates[],
  answers: Record<IsoDate, PeriodAnswers>,
  today: IsoDate,
): Suggestion {
  let days = 0;
  let longBleeding = false;
  const questions: Question[] = [];
  const sorted = [...periods].sort((a, b) => (a.start < b.start ? -1 : 1));

  for (const p of sorted) {
    const lastSeen = p.end ?? today;
    if (lastSeen < range.start || p.start > range.end) continue;
    const a = answers[p.start] ?? {};
    const from = p.start > range.start ? p.start : range.start;
    const to = lastSeen < range.end ? lastSeen : range.end;

    if (p.start >= range.start) questions.push({ periodStart: p.start, kind: 'start', date: p.start, answer: a.start ?? null });
    if (p.end !== null && p.end <= range.end) {
      questions.push({ periodStart: p.start, kind: 'end', date: p.end, answer: a.end ?? null });
    }

    for (let d = from; d <= to; d = addDays(d, 1)) {
      if (daysBetween(p.start, d) + 1 > makeupMaxBleedingDays) {
        longBleeding = true;
        break;
      }
      if (d === p.start && a.start !== 'yes') continue;
      if (d === p.end && a.end === 'yes') continue;
      days += 1;
    }
  }
  return { days, questions, longBleeding };
}

// One year as the screen shows it: owed, done, left. Left never goes below zero.
export type YearSummary = {
  year: RamadanYear;
  dates: RamadanDates | null; // null: an older year she added by hand
  range: { start: IsoDate; end: IsoDate } | null;
  suggestion: Suggestion;
  owed: number;
  done: number;
  left: number;
  suggestionChanged: boolean; // her log now suggests another number than when she confirmed
};

export type MakeupInput = {
  calendar: readonly RamadanDates[];
  years: readonly RamadanYear[];
  makeupDays: readonly MakeupDay[];
  periods: readonly PeriodDates[];
  today: IsoDate;
};

// Every year to show, oldest first: older years she added, then each Ramadan that has started.
// A Ramadan from before she began logging shows only if it has something saved,
// so a new user is not shown empty years. The latest started Ramadan always shows.
export function makeupSummary({ calendar, years, makeupDays, periods, today }: MakeupInput): YearSummary[] {
  const saved = new Map(years.map((y) => [y.hijriYear, y]));
  const started = calendar.filter((c) => addDays(c.start, saved.get(c.hijriYear)?.startShift ?? 0) <= today);
  const latest = started.length > 0 ? started[started.length - 1].hijriYear : null;
  const firstLog = periods.length > 0 ? periods.reduce((m, p) => (p.start < m ? p.start : m), periods[0].start) : null;
  const doneByYear = (y: number) => makeupDays.filter((m) => m.hijriYear === y).length;

  // A saved year shows while it holds a number of hers. Set back to zero, it goes away.
  const shown = new Set<number>(years.filter((y) => y.manualDays > 0 || y.confirmedDays !== null).map((y) => y.hijriYear));
  for (const c of started) {
    if (c.hijriYear === latest || (firstLog !== null && c.end >= firstLog)) shown.add(c.hijriYear);
  }
  for (const m of makeupDays) shown.add(m.hijriYear);

  return [...shown]
    .sort((a, b) => a - b)
    .map((hijriYear) => {
      const year = saved.get(hijriYear) ?? emptyYear(hijriYear);
      const dates = calendar.find((c) => c.hijriYear === hijriYear) ?? null;
      const range = dates ? ramadanRange(dates, year) : null;
      const suggestion = range
        ? suggestDays(range, periods, year.answers, today)
        : { days: 0, questions: [], longBleeding: false };
      const owed = (year.confirmedDays ?? suggestion.days) + year.manualDays;
      const done = doneByYear(hijriYear);
      return {
        year,
        dates,
        range,
        suggestion,
        owed,
        done,
        left: Math.max(0, owed - done),
        suggestionChanged: year.confirmedDays !== null && year.suggestedAtConfirm !== suggestion.days,
      };
    });
}

// Days left from older years are used up first.
export function yearForNextMakeup(summary: readonly YearSummary[]): number | null {
  return summary.find((s) => s.left > 0)?.year.hijriYear ?? null;
}

export const totals = (summary: readonly YearSummary[]) => ({
  owed: summary.reduce((n, s) => n + s.owed, 0),
  done: summary.reduce((n, s) => n + s.done, 0),
  left: summary.reduce((n, s) => n + s.left, 0),
});

export type MakeupProblem = 'dateInvalid' | 'dateInFuture' | 'alreadyLogged' | 'nothingLeft';

// "I made up a day": the date must be real, not in the future, and not logged twice.
// With no days left, nothing is saved, so the number never goes below zero.
export function checkMakeupDay(
  date: IsoDate,
  today: IsoDate,
  summary: readonly YearSummary[],
  makeupDays: readonly MakeupDay[],
): MakeupProblem[] {
  if (!isIsoDate(date)) return ['dateInvalid'];
  if (date > today) return ['dateInFuture'];
  if (makeupDays.some((m) => m.date === date)) return ['alreadyLogged'];
  if (yearForNextMakeup(summary) === null) return ['nothingLeft'];
  return [];
}

export type YearProblem = 'numberInvalid' | 'moreThanRamadan' | 'shiftInvalid' | 'yearInvalid';

// Her numbers for one year: whole days, and one Ramadan gives at most 30.
export function checkYear(year: RamadanYear): YearProblem[] {
  const problems: YearProblem[] = [];
  if (!Number.isInteger(year.hijriYear) || year.hijriYear < 1400 || year.hijriYear > 1600) problems.push('yearInvalid');
  const numbers = [year.manualDays, ...(year.confirmedDays === null ? [] : [year.confirmedDays])];
  if (numbers.some((n) => !Number.isInteger(n) || n < 0)) problems.push('numberInvalid');
  else if ((year.confirmedDays ?? 0) + year.manualDays > ramadanMaxDays) problems.push('moreThanRamadan');
  if ([year.startShift, year.endShift].some((s) => !Number.isInteger(s) || Math.abs(s) > ramadanShiftMax)) {
    problems.push('shiftInvalid');
  }
  return problems;
}

// Reads the saved answers. Anything unknown is dropped, so a bad value never counts.
export function parseAnswers(text: string): Record<IsoDate, PeriodAnswers> {
  try {
    const raw = JSON.parse(text) as Record<string, { start?: unknown; end?: unknown }>;
    const out: Record<IsoDate, PeriodAnswers> = {};
    for (const [date, a] of Object.entries(raw ?? {})) {
      if (!isIsoDate(date) || typeof a !== 'object' || a === null) continue;
      const clean: PeriodAnswers = {};
      if ((startAnswers as readonly unknown[]).includes(a.start)) clean.start = a.start as StartAnswer;
      if ((endAnswers as readonly unknown[]).includes(a.end)) clean.end = a.end as EndAnswer;
      out[date] = clean;
    }
    return out;
  } catch {
    return {};
  }
}
