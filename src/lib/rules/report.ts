import type { Bleeding, DailyLog, Mood, Pain } from './dailyLog';
import { bleedingLevels, painLevels } from './dailyLog';
import { addDays, daysInMonth, parseIsoDate, toIsoDate, type IsoDate } from './dates';
import { averageLength, cycleHistory, periodHistory, symptomCounts, type CycleRow, type SymptomCount } from './history';
import type { reportMonths } from './limits';
import type { PauseDates } from './pause';
import { periodLength, type PeriodDates } from './periods';

// The doctor report. Built only from periods and daily logs:
// make-up days are not an input, so they can never appear (PRD).
export type ReportMonths = (typeof reportMonths)[number];
export type ReportExtras = { notes: boolean; medicine: boolean; mood: boolean }; // all off unless she ticks them

export type ReportPeriod = { start: IsoDate; end: IsoDate | null; length: number }; // end null: still going
export type ReportDay = { date: IsoDate; mood?: Mood; medicine?: string; notes?: string };

export type Report = {
  from: IsoDate;
  to: IsoDate;
  periods: ReportPeriod[]; // oldest first
  cycles: CycleRow[]; // full cycles that start in the range
  averageCycle: number | null;
  averagePeriod: number | null;
  loggedDays: number;
  bleeding: { level: Bleeding; days: number }[];
  pain: { level: Pain; days: number }[];
  symptoms: SymptomCount[];
  extraDays: ReportDay[]; // only what she ticked, only days that have it
};

export type ReportInput = {
  periods: readonly PeriodDates[];
  pauses: readonly PauseDates[];
  logs: readonly DailyLog[];
  months: ReportMonths;
  extras: ReportExtras;
  today: IsoDate;
};

// The same day N months ago (31 March - 1 month = 28 or 29 February), plus one day.
export function reportStart(today: IsoDate, months: number): IsoDate {
  const d = parseIsoDate(today)!;
  const index = d.year * 12 + (d.month - 1) - months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return addDays(toIsoDate(year, month, Math.min(d.day, daysInMonth(year, month))), 1);
}

export function buildReport({ periods, pauses, logs, months, extras, today }: ReportInput): Report {
  const from = reportStart(today, months);
  const periodsIn = [...periods]
    .filter((p) => p.start <= today && (p.end ?? today) >= from)
    .sort((a, b) => (a.start < b.start ? -1 : 1))
    .map((p) => ({ start: p.start, end: p.end, length: periodLength(p, p.end ?? today) }));
  const cycles = cycleHistory(periods, pauses, Infinity).filter((c) => c.start >= from && c.end <= today);
  const ended = periodHistory(periods, Infinity).filter((p) => p.start >= from && p.end <= today);
  const logsIn = logs.filter((l) => l.date >= from && l.date <= today).sort((a, b) => (a.date < b.date ? -1 : 1));

  const extraDays: ReportDay[] = [];
  for (const l of logsIn) {
    const day: ReportDay = { date: l.date };
    if (extras.mood && l.mood) day.mood = l.mood;
    if (extras.medicine && l.medicine.trim()) day.medicine = l.medicine.trim();
    if (extras.notes && l.notes.trim()) day.notes = l.notes.trim();
    if (Object.keys(day).length > 1) extraDays.push(day);
  }

  return {
    from,
    to: today,
    periods: periodsIn,
    cycles,
    averageCycle: averageLength(cycles),
    averagePeriod: averageLength(ended),
    loggedDays: logsIn.length,
    bleeding: bleedingLevels.map((level) => ({ level, days: logsIn.filter((l) => l.bleeding === level).length })).filter((b) => b.days > 0),
    pain: painLevels.map((level) => ({ level, days: logsIn.filter((l) => l.pain === level).length })).filter((p) => p.days > 0),
    symptoms: symptomCounts(logsIn),
    extraDays,
  };
}
