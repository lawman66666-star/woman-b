import { addDays } from '../dates';
import { activePause, checkPause, gapTouchesPause, latestPause } from '../pause';
import { forecast, predictNext, recentCycles } from '../prediction';
import type { PeriodDates } from '../periods';

const today = '2026-12-20';

describe('pause rules', () => {
  it('refuses future dates, an end before the start, and two pauses on', () => {
    expect(checkPause({ start: '2026-12-21', end: null }, [], today)).toEqual(['startInFuture']);
    expect(checkPause({ start: '2026-12-10', end: '2026-12-01' }, [], today)).toEqual(['endBeforeStart']);
    const on = [{ id: 1, start: '2026-11-01', end: null }];
    expect(checkPause({ start: '2026-12-01', end: null }, on, today)).toEqual(['anotherStillOn']);
  });

  it('refuses overlapping pauses, but lets a pause end itself', () => {
    const past = [{ id: 1, start: '2026-03-01', end: '2026-06-01' }];
    expect(checkPause({ start: '2026-05-01', end: '2026-07-01' }, past, today)).toEqual(['overlaps']);
    const on = [{ id: 2, start: '2026-11-01', end: null }];
    expect(checkPause({ start: '2026-11-01', end: today }, on, today, 2)).toEqual([]);
  });

  it('finds the pause that is on and the latest one', () => {
    const pauses = [
      { start: '2025-01-01', end: '2025-09-01' },
      { start: '2026-02-01', end: null },
    ];
    expect(activePause(pauses)).toEqual(pauses[1]);
    expect(latestPause(pauses)).toEqual(pauses[1]);
    expect(gapTouchesPause('2026-01-20', '2026-03-01', pauses)).toBe(true);
    expect(gapTouchesPause('2025-10-01', '2025-10-29', pauses)).toBe(false);
  });
});

// Periods every 28 days from 2026-01-01, each 5 days long.
function periods28(count: number, from = '2026-01-01'): PeriodDates[] {
  return Array.from({ length: count }, (_, i) => {
    const start = addDays(from, i * 28);
    return { start, end: addDays(start, 4) };
  });
}
const base = { answeredCycleLength: null, answeredLastPeriodStart: null };

describe('prediction with a pause', () => {
  it('stops predictions and late messages while a pause is on', () => {
    const periods = periods28(3); // last start 2026-02-26
    const pauses = [{ start: '2026-03-10', end: null }];
    // Without the pause this day would be "late".
    expect(predictNext({ ...base, periods, today: '2026-06-01' })!.status).toBe('late');
    expect(predictNext({ ...base, periods, pauses, today: '2026-06-01' })).toBeNull();
    expect(forecast({ ...base, periods, pauses, today: '2026-06-01' })).toEqual({ kind: 'paused', since: '2026-03-10' });
  });

  it('after the pause ends, waits for the first new period', () => {
    const periods = periods28(3);
    const pauses = [{ start: '2026-03-10', end: '2026-11-20' }];
    expect(forecast({ ...base, periods, pauses, today })).toEqual({ kind: 'afterPause' });
  });

  it('starts again after the first new period, and the long gap is not a cycle', () => {
    const before = periods28(4); // 3 cycles of 28 days, last start 2026-03-26
    const after = [{ start: '2026-12-01', end: '2026-12-05' }];
    const pauses = [{ start: '2026-04-10', end: '2026-11-20' }];
    const starts = [...before, ...after].map((p) => p.start);
    expect(recentCycles(starts, pauses)).toEqual([28, 28, 28]);
    const f = forecast({ ...base, periods: [...before, ...after], pauses, today });
    expect(f.kind).toBe('ready');
    if (f.kind === 'ready') {
      expect(f.prediction.cycleLength).toBe(28);
      expect(f.prediction.lastStart).toBe('2026-12-01');
      expect(f.prediction.uncertain).toBe(false);
    }
  });
});
