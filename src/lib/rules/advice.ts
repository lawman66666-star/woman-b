import type { AgeGroup } from './onboarding';
import { addDays, daysBetween, type IsoDate } from './dates';
import {
  adviceBleedingDays,
  adviceCycleRange,
  adviceCyclesChecked,
  adviceCyclesNeeded,
  adviceNoPeriodDays,
  adviceQuietDays,
} from './limits';
import { gapTouchesPause, type PauseDates } from './pause';
import { periodLength, type PeriodDates } from './periods';

// Health advice: calm words that suggest seeing a doctor. No diagnosis.
export const adviceIds = ['longBleeding', 'noPeriod', 'shortCycles', 'longCycles'] as const;
export type AdviceId = (typeof adviceIds)[number];
export type AdviceShown = { id: AdviceId; date: IsoDate }; // the last day each advice was shown

export type AdviceInput = {
  periods: readonly PeriodDates[];
  pauses: readonly PauseDates[];
  ageGroup: AgeGroup | null;
  answeredLastPeriodStart: IsoDate | null;
  today: IsoDate;
};

// Which limits her log crosses today. During a pregnancy pause, nothing.
export function findAdvice({ periods, pauses, ageGroup, answeredLastPeriodStart, today }: AdviceInput): AdviceId[] {
  if (pauses.some((p) => p.end === null)) return [];
  const found: AdviceId[] = [];
  const sorted = [...periods].sort((a, b) => (a.start < b.start ? -1 : 1));
  const latest = sorted.at(-1) ?? null;

  // Bleeding for more than 7 days: the latest period, ended or still going.
  if (latest && periodLength(latest, today) > adviceBleedingDays) found.push('longBleeding');

  // No period for 90 days. Counting starts again when a pause ends.
  const lastStart = [latest?.start, answeredLastPeriodStart].filter((d): d is IsoDate => !!d).sort().at(-1);
  const lastPauseEnd = pauses.map((p) => p.end).filter((d): d is IsoDate => !!d).sort().at(-1);
  const from = [lastStart, lastPauseEnd ? addDays(lastPauseEnd, 1) : undefined].filter((d): d is IsoDate => !!d).sort().at(-1);
  const stillBleeding = latest !== null && latest.end === null;
  if (from && !stillBleeding && daysBetween(from, today) >= adviceNoPeriodDays) found.push('noPeriod');

  // Repeated short or long cycles: 2 of her last 3 full cycles. Gaps that touch a pause are left out.
  const range = ageGroup === 'teen' ? adviceCycleRange.teen : adviceCycleRange.adult;
  const starts = sorted.map((p) => p.start);
  const cycles: number[] = [];
  for (let i = 1; i < starts.length; i++) {
    if (!gapTouchesPause(starts[i - 1], starts[i], pauses)) cycles.push(daysBetween(starts[i - 1], starts[i]));
  }
  const recent = cycles.slice(-adviceCyclesChecked);
  if (recent.filter((c) => c < range.min).length >= adviceCyclesNeeded) found.push('shortCycles');
  if (recent.filter((c) => c > range.max).length >= adviceCyclesNeeded) found.push('longCycles');
  return found;
}

// What the screen shows today. Advice shown earlier today stays for the rest of the day;
// shown 1 to 29 days ago, it waits; after 30 days it can show again.
export function adviceToShow(found: readonly AdviceId[], shown: readonly AdviceShown[], today: IsoDate): AdviceId[] {
  return found.filter((id) => {
    const last = shown.find((s) => s.id === id);
    if (!last) return true;
    const days = daysBetween(last.date, today);
    return days === 0 || days >= adviceQuietDays;
  });
}

// Advice to record as shown today: shown now and not already recorded today.
export function adviceToRecord(visible: readonly AdviceId[], shown: readonly AdviceShown[], today: IsoDate): AdviceId[] {
  return visible.filter((id) => shown.find((s) => s.id === id)?.date !== today);
}
