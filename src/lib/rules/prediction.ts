import { addDays, daysBetween, type IsoDate } from './dates';
import {
  cycleLengthInput,
  defaultCycleLength,
  earlyRangeHalfWidth,
  historyRangeHalfWidth,
  irregularSpreadDays,
  minCyclesForHistory,
  predictionCycles,
} from './limits';
import { activePause, gapTouchesPause, latestPause, type PauseDates } from './pause';
import type { PeriodDates } from './periods';

export type PredictionInput = {
  periods: readonly PeriodDates[];
  // From the first questions. Either may be null ("I don't know").
  answeredCycleLength: number | null;
  answeredLastPeriodStart: IsoDate | null;
  // Pregnancy pauses. Missing means none.
  pauses?: readonly PauseDates[];
  today: IsoDate;
};

export type Prediction = {
  // Day 1 is the first day of her latest period.
  cycleDay: number;
  lastStart: IsoDate;
  // 'early': fewer than 2 full cycles, so it uses her answer or 28 days.
  basis: 'early' | 'history';
  cycleLength: number;
  cyclesUsed: number;
  expected: IsoDate;
  rangeStart: IsoDate;
  rangeEnd: IsoDate;
  // Her cycles change a lot, so the estimate is less certain.
  uncertain: boolean;
  // before: the range has not started. inRange: it may start any day. late: the range has passed.
  status: 'before' | 'inRange' | 'late';
  daysUntilRange: number;
  daysLate: number;
};

// A gap between two starts counts as a full cycle only inside the lengths she could type.
// A longer gap usually means a period was not logged, so it would pull the average up.
function isFullCycle(days: number): boolean {
  return days >= cycleLengthInput.min && days <= cycleLengthInput.max;
}

// All known period starts, oldest first. Her first-questions answer counts too,
// unless it falls inside a period she logged.
export function periodStarts(
  periods: readonly PeriodDates[],
  answeredLastPeriodStart: IsoDate | null,
  today: IsoDate,
): IsoDate[] {
  const starts = new Set(periods.map((p) => p.start));
  const a = answeredLastPeriodStart;
  if (a && a <= today && !periods.some((p) => p.start <= a && a <= (p.end ?? today))) starts.add(a);
  return [...starts].sort();
}

// The last full cycles, oldest first, at most 6.
// A gap that touches a pause is not a cycle (PRD: the pause is not a long cycle).
export function recentCycles(starts: readonly IsoDate[], pauses: readonly PauseDates[] = []): number[] {
  const cycles: number[] = [];
  for (let i = 1; i < starts.length; i++) {
    const days = daysBetween(starts[i - 1], starts[i]);
    if (isFullCycle(days) && !gapTouchesPause(starts[i - 1], starts[i], pauses)) cycles.push(days);
  }
  return cycles.slice(-predictionCycles);
}

function standardDeviation(values: readonly number[]): number {
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  return Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length);
}

// What the home screen can say about the next period.
// paused: a pause is on, so no prediction and no late message.
// afterPause: the pause ended; predictions start again after the first new period.
export type Forecast =
  | { kind: 'paused'; since: IsoDate }
  | { kind: 'afterPause' }
  | { kind: 'noData' }
  | { kind: 'ready'; prediction: Prediction };

export function forecast(input: PredictionInput): Forecast {
  const pauses = input.pauses ?? [];
  const on = activePause(pauses);
  if (on) return { kind: 'paused', since: on.start };
  const starts = periodStarts(input.periods, input.answeredLastPeriodStart, input.today);
  const last = latestPause(pauses);
  if (last && (starts.length === 0 || starts[starts.length - 1] <= last.start)) return { kind: 'afterPause' };
  const prediction = predictNext(input);
  return prediction ? { kind: 'ready', prediction } : { kind: 'noData' };
}

// The next period as a range of days. Null when we know no period start at all,
// while a pause is on, or before the first period after a pause.
export function predictNext(input: PredictionInput): Prediction | null {
  const { today } = input;
  const pauses = input.pauses ?? [];
  if (activePause(pauses)) return null;
  const starts = periodStarts(input.periods, input.answeredLastPeriodStart, today);
  if (starts.length === 0) return null;
  const lastStart = starts[starts.length - 1];
  const last = latestPause(pauses);
  if (last && lastStart <= last.start) return null;
  const cycles = recentCycles(starts, pauses);

  let basis: Prediction['basis'];
  let cycleLength: number;
  let halfWidth: number;
  let uncertain = false;
  if (cycles.length < minCyclesForHistory) {
    basis = 'early';
    cycleLength = input.answeredCycleLength ?? defaultCycleLength;
    halfWidth = earlyRangeHalfWidth;
  } else {
    basis = 'history';
    cycleLength = Math.round(cycles.reduce((s, v) => s + v, 0) / cycles.length);
    const spread = Math.max(...cycles) - Math.min(...cycles);
    halfWidth = Math.min(
      historyRangeHalfWidth.max,
      Math.max(historyRangeHalfWidth.min, Math.ceil(standardDeviation(cycles))),
    );
    uncertain = spread > irregularSpreadDays;
  }

  const expected = addDays(lastStart, cycleLength);
  const rangeStart = addDays(expected, -halfWidth);
  const rangeEnd = addDays(expected, halfWidth);
  const status: Prediction['status'] =
    today < rangeStart ? 'before' : today <= rangeEnd ? 'inRange' : 'late';

  return {
    cycleDay: daysBetween(lastStart, today) + 1,
    lastStart,
    basis,
    cycleLength,
    cyclesUsed: cycles.length,
    expected,
    rangeStart,
    rangeEnd,
    uncertain,
    status,
    daysUntilRange: Math.max(0, daysBetween(today, rangeStart)),
    daysLate: Math.max(0, daysBetween(rangeEnd, today)),
  };
}
