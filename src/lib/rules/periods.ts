import { daysBetween, isIsoDate, type IsoDate } from './dates';
import { askIfEndedAfterDays } from './limits';

// A period as the rules see it. end = null means it has not ended yet.
export type PeriodDates = { start: IsoDate; end: IsoDate | null };
export type SavedPeriod = PeriodDates & { id: number };

export type PeriodProblem =
  | 'dateInvalid'
  | 'startInFuture'
  | 'endInFuture'
  | 'endBeforeStart'
  | 'overlaps'
  | 'anotherStillOpen';

// An open period counts up to today.
function lastDay(p: PeriodDates, today: IsoDate): IsoDate {
  return p.end ?? today;
}

// Checks a new or edited period against the others. `ignoreId` is the period being edited.
export function checkPeriod(
  candidate: PeriodDates,
  others: readonly SavedPeriod[],
  today: IsoDate,
  ignoreId?: number,
): PeriodProblem[] {
  const { start, end } = candidate;
  if (!isIsoDate(start) || (end !== null && !isIsoDate(end))) return ['dateInvalid'];

  const problems: PeriodProblem[] = [];
  if (start > today) problems.push('startInFuture');
  if (end !== null && end > today) problems.push('endInFuture');
  if (end !== null && end < start) problems.push('endBeforeStart');
  if (problems.length > 0) return problems;

  const rest = others.filter((p) => p.id !== ignoreId);
  if (end === null && rest.some((p) => p.end === null)) problems.push('anotherStillOpen');
  const candidateEnd = lastDay(candidate, today);
  const overlaps = rest.some((p) => start <= lastDay(p, today) && p.start <= candidateEnd);
  if (overlaps) problems.push('overlaps');
  return problems;
}

// The period that has started and not ended, if any.
export function openPeriod<T extends PeriodDates>(periods: readonly T[]): T | null {
  return periods.find((p) => p.end === null) ?? null;
}

// PRD: after 10 days with no end date, ask her if it ended.
export function shouldAskIfEnded(p: PeriodDates, today: IsoDate): boolean {
  return p.end === null && daysBetween(p.start, today) + 1 > askIfEndedAfterDays;
}

// Is this day inside one of her periods? Open periods count up to today.
export function isPeriodDay(date: IsoDate, periods: readonly PeriodDates[], today: IsoDate): boolean {
  return date <= today && periods.some((p) => p.start <= date && date <= lastDay(p, today));
}

// Number of days, counting the first and last day.
export function periodLength(p: PeriodDates, today: IsoDate): number {
  return daysBetween(p.start, lastDay(p, today)) + 1;
}

// Newest first.
export function sortPeriods<T extends PeriodDates>(periods: readonly T[]): T[] {
  return [...periods].sort((a, b) => (a.start < b.start ? 1 : a.start > b.start ? -1 : 0));
}
