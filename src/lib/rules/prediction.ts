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
import type { PeriodDates } from './periods';

export type PredictionInput = {
  periods: readonly PeriodDates[];
  // From the first questions. Either may be null ("I don't know").
  answeredCycleLength: number | null;
  answeredLastPeriodStart: IsoDate | null;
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
export function recentCycles(starts: readonly IsoDate[]): number[] {
  const cycles: number[] = [];
  for (let i = 1; i < starts.length; i++) {
    const days = daysBetween(starts[i - 1], starts[i]);
    if (isFullCycle(days)) cycles.push(days);
  }
  return cycles.slice(-predictionCycles);
}

function standardDeviation(values: readonly number[]): number {
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  return Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length);
}

// The next period as a range of days. Null when we know no period start at all.
export function predictNext(input: PredictionInput): Prediction | null {
  const { today } = input;
  const starts = periodStarts(input.periods, input.answeredLastPeriodStart, today);
  if (starts.length === 0) return null;
  const lastStart = starts[starts.length - 1];
  const cycles = recentCycles(starts);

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
