import type { DailyLog, Symptom } from './dailyLog';
import { symptomList } from './dailyLog';
import { addDays, daysBetween, type IsoDate } from './dates';
import { cycleLengthInput, historyItems } from './limits';
import { gapTouchesPause, type PauseDates } from './pause';
import { periodLength, type PeriodDates } from './periods';

// One full cycle: from one period start to the day before the next one.
export type CycleRow = { start: IsoDate; end: IsoDate; length: number };
export type PeriodRow = { start: IsoDate; end: IsoDate; length: number };
export type SymptomCount = { symptom: Symptom; days: number };

// Full cycles from logged periods, oldest first, the last 12.
// Same rule as the prediction: gaps outside 15–60 days or touching a pause are left out.
export function cycleHistory(
  periods: readonly PeriodDates[],
  pauses: readonly PauseDates[] = [],
  limit: number = historyItems,
): CycleRow[] {
  const starts = [...new Set(periods.map((p) => p.start))].sort();
  const rows: CycleRow[] = [];
  for (let i = 1; i < starts.length; i++) {
    const length = daysBetween(starts[i - 1], starts[i]);
    if (length < cycleLengthInput.min || length > cycleLengthInput.max) continue;
    if (gapTouchesPause(starts[i - 1], starts[i], pauses)) continue;
    rows.push({ start: starts[i - 1], end: addDays(starts[i], -1), length });
  }
  return rows.slice(-limit);
}

// Ended periods, oldest first, the last 12. An open period is not finished, so it is left out.
export function periodHistory(periods: readonly PeriodDates[], limit: number = historyItems): PeriodRow[] {
  return periods
    .filter((p): p is { start: IsoDate; end: IsoDate } => p.end !== null)
    .sort((a, b) => (a.start < b.start ? -1 : 1))
    .map((p) => ({ start: p.start, end: p.end, length: periodLength(p, p.end) }))
    .slice(-limit);
}

// On how many logged days each symptom was chosen. Most common first; symptoms never chosen are left out.
export function symptomCounts(logs: readonly DailyLog[]): SymptomCount[] {
  return symptomList
    .map((symptom) => ({ symptom, days: logs.filter((l) => l.symptoms.includes(symptom)).length }))
    .filter((c) => c.days > 0)
    .sort((a, b) => b.days - a.days);
}

// Whole-day average, or null with nothing to average.
export function averageLength(rows: readonly { length: number }[]): number | null {
  if (rows.length === 0) return null;
  return Math.round(rows.reduce((s, r) => s + r.length, 0) / rows.length);
}
