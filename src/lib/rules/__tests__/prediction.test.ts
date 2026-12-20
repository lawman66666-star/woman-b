import { addDays, daysBetween } from '../dates';
import { periodStarts, predictNext, recentCycles } from '../prediction';
import type { PeriodDates } from '../periods';

// Builds periods from cycle lengths, starting on 2026-01-01, each 5 days long.
function periodsFrom(cycleLengths: number[]): PeriodDates[] {
  let start = '2026-01-01';
  const out: PeriodDates[] = [{ start, end: addDays(start, 4) }];
  for (const len of cycleLengths) {
    start = addDays(start, len);
    out.push({ start, end: addDays(start, 4) });
  }
  return out;
}

const base = { answeredCycleLength: null, answeredLastPeriodStart: null };

describe('predictNext', () => {
  it('knows nothing without any period start', () => {
    expect(predictNext({ ...base, periods: [], today: '2026-03-01' })).toBeNull();
  });

  it('with one period gives an early estimate from 28 days', () => {
    const p = predictNext({ ...base, periods: periodsFrom([]), today: '2026-01-10' })!;
    expect(p.basis).toBe('early');
    expect(p.cycleLength).toBe(28);
    expect(p.expected).toBe('2026-01-29');
    expect([p.rangeStart, p.rangeEnd]).toEqual(['2026-01-26', '2026-02-01']);
    expect(p.cycleDay).toBe(10);
    expect(p.status).toBe('before');
    expect(p.daysUntilRange).toBe(16);
  });

  it('early estimate uses her own answer when she gave one', () => {
    const p = predictNext({ ...base, answeredCycleLength: 32, periods: periodsFrom([]), today: '2026-01-02' })!;
    expect(p.cycleLength).toBe(32);
    expect(p.basis).toBe('early');
  });

  it('uses the first-questions date when nothing is logged', () => {
    const p = predictNext({ ...base, answeredLastPeriodStart: '2026-02-01', periods: [], today: '2026-02-05' })!;
    expect(p.lastStart).toBe('2026-02-01');
    expect(p.cycleDay).toBe(5);
  });

  it('with 6 regular cycles the range is narrow and certain', () => {
    const periods = periodsFrom([28, 29, 28, 27, 28, 28]);
    const p = predictNext({ ...base, periods, today: periods[periods.length - 1].start })!;
    expect(p.basis).toBe('history');
    expect(p.cyclesUsed).toBe(6);
    expect(p.cycleLength).toBe(28);
    expect(p.uncertain).toBe(false);
    expect(p.rangeEnd > p.rangeStart).toBe(true);
    // plus or minus 2 days: 5 days in all
    expect(addDays(p.rangeStart, 4)).toBe(p.rangeEnd);
  });

  it('with irregular cycles the range is wider and marked less certain', () => {
    const regular = periodsFrom([28, 29, 28, 27, 28, 28]);
    const irregular = periodsFrom([24, 38, 26, 41, 22, 33]);
    const r = predictNext({ ...base, periods: regular, today: '2026-06-01' })!;
    const i = predictNext({ ...base, periods: irregular, today: '2026-06-01' })!;
    const width = (p: typeof r) => daysBetween(p.rangeStart, p.rangeEnd) + 1;
    expect(i.uncertain).toBe(true);
    expect(addDays(i.rangeStart, 14)).toBe(i.rangeEnd); // capped at plus or minus 7
    expect(width(i)).toBeGreaterThan(width(r));
  });

  it('uses only the last 6 full cycles', () => {
    const periods = periodsFrom([40, 40, 40, 28, 28, 28, 28, 28, 28]);
    const p = predictNext({ ...base, periods, today: '2026-12-01' })!;
    expect(p.cyclesUsed).toBe(6);
    expect(p.cycleLength).toBe(28);
  });

  it('says inRange inside the range and late after it', () => {
    const periods = periodsFrom([]);
    expect(predictNext({ ...base, periods, today: '2026-01-29' })!.status).toBe('inRange');
    const late = predictNext({ ...base, periods, today: '2026-02-05' })!;
    expect(late.status).toBe('late');
    expect(late.daysLate).toBe(4);
  });
});

describe('cycles', () => {
  it('skips gaps longer than 60 days (a period was probably not logged)', () => {
    expect(recentCycles(['2026-01-01', '2026-01-29', '2026-05-01', '2026-05-29'])).toEqual([28, 28]);
  });

  it('adds the answered date unless it is inside a logged period', () => {
    const periods = [{ start: '2026-03-01', end: '2026-03-05' }];
    expect(periodStarts(periods, '2026-02-01', '2026-03-10')).toEqual(['2026-02-01', '2026-03-01']);
    expect(periodStarts(periods, '2026-03-03', '2026-03-10')).toEqual(['2026-03-01']);
  });
});
