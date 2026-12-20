import { isIsoDate, type IsoDate } from './dates';

// A pause of predictions, for pregnancy (PRD "Pregnancy pause").
// end = null means it is still on.
export type PauseDates = { start: IsoDate; end: IsoDate | null };
export type SavedPause = PauseDates & { id: number };

export type PauseProblem =
  | 'dateInvalid'
  | 'startInFuture'
  | 'endInFuture'
  | 'endBeforeStart'
  | 'overlaps'
  | 'anotherStillOn';

// Far in the future: a pause that is still on covers every day from its start.
const OPEN_END = '9999-12-31';
const lastDay = (p: PauseDates): IsoDate => p.end ?? OPEN_END;

export function checkPause(
  candidate: PauseDates,
  others: readonly SavedPause[],
  today: IsoDate,
  ignoreId?: number,
): PauseProblem[] {
  const { start, end } = candidate;
  if (!isIsoDate(start) || (end !== null && !isIsoDate(end))) return ['dateInvalid'];
  const problems: PauseProblem[] = [];
  if (start > today) problems.push('startInFuture');
  if (end !== null && end > today) problems.push('endInFuture');
  if (end !== null && end < start) problems.push('endBeforeStart');
  if (problems.length > 0) return problems;

  const rest = others.filter((p) => p.id !== ignoreId);
  if (end === null && rest.some((p) => p.end === null)) problems.push('anotherStillOn');
  else if (rest.some((p) => start <= lastDay(p) && p.start <= lastDay(candidate))) problems.push('overlaps');
  return problems;
}

// The pause that is on now, if any.
export function activePause<T extends PauseDates>(pauses: readonly T[]): T | null {
  return pauses.find((p) => p.end === null) ?? null;
}

// The most recent pause by start date.
export function latestPause<T extends PauseDates>(pauses: readonly T[]): T | null {
  return pauses.reduce<T | null>((latest, p) => (!latest || p.start > latest.start ? p : latest), null);
}

// Does any pause touch the days from `from` to `to`? Such a gap is not a cycle.
export function gapTouchesPause(from: IsoDate, to: IsoDate, pauses: readonly PauseDates[]): boolean {
  return pauses.some((p) => p.start <= to && from <= lastDay(p));
}

// Newest first.
export function sortPauses<T extends PauseDates>(pauses: readonly T[]): T[] {
  return [...pauses].sort((a, b) => (a.start < b.start ? 1 : a.start > b.start ? -1 : 0));
}
