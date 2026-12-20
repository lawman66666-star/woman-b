import { useState } from 'react';

import type { IsoDate } from '@/lib/rules/dates';
import { openPeriod, type PeriodProblem } from '@/lib/rules/periods';
import { useAppStore } from '@/lib/store';

// One-tap marking: with an open period it saves the end, otherwise a new start.
export function usePeriodMark(today: IsoDate) {
  const periods = useAppStore((s) => s.periods);
  const addPeriod = useAppStore((s) => s.addPeriod);
  const updatePeriod = useAppStore((s) => s.updatePeriod);
  const [problems, setProblems] = useState<PeriodProblem[]>([]);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const open = openPeriod(periods);

  async function mark(date: IsoDate): Promise<boolean> {
    setBusy(true);
    setSaved(false);
    const result = open
      ? await updatePeriod(open.id, { start: open.start, end: date }, today)
      : await addPeriod({ start: date, end: null }, today);
    setBusy(false);
    setProblems(result.problems);
    setSaved(result.saved);
    return result.saved;
  }

  function clear() {
    setProblems([]);
    setSaved(false);
  }

  return { open, mark, busy, problems, saved, clear };
}
