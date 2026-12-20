import { emptyLog } from '../dailyLog';
import { averageLength, cycleHistory, periodHistory, symptomCounts } from '../history';

const periods = [
  { start: '2026-09-01', end: '2026-09-05' },
  { start: '2026-09-29', end: '2026-10-04' },
  { start: '2026-10-28', end: '2026-11-01' },
  { start: '2026-12-20', end: null }, // still going
];

describe('history', () => {
  it('lists full cycles with the same numbers as the calendar', () => {
    expect(cycleHistory(periods)).toEqual([
      { start: '2026-09-01', end: '2026-09-28', length: 28 },
      { start: '2026-09-29', end: '2026-10-27', length: 29 },
      { start: '2026-10-28', end: '2026-12-19', length: 53 },
    ]);
  });

  it('leaves out a gap that touches a pause', () => {
    const pauses = [{ start: '2026-11-10', end: '2026-12-01' }];
    expect(cycleHistory(periods, pauses).map((c) => c.length)).toEqual([28, 29]);
  });

  it('lists ended periods with their lengths, counting both ends', () => {
    expect(periodHistory(periods).map((p) => p.length)).toEqual([5, 6, 5]);
  });

  it('keeps only the last 12', () => {
    const many = Array.from({ length: 20 }, (_, i) => {
      const start = `2025-${String((i % 12) + 1).padStart(2, '0')}-0${i < 12 ? 1 : 5}`;
      return { start, end: start };
    });
    expect(periodHistory(many)).toHaveLength(12);
  });

  it('counts symptom days, most common first', () => {
    const logs = [
      { ...emptyLog('2026-12-01'), symptoms: ['cramps' as const, 'acne' as const] },
      { ...emptyLog('2026-12-02'), symptoms: ['cramps' as const] },
      { ...emptyLog('2026-12-03'), mood: 'calm' as const },
    ];
    expect(symptomCounts(logs)).toEqual([
      { symptom: 'cramps', days: 2 },
      { symptom: 'acne', days: 1 },
    ]);
  });

  it('averages whole days', () => {
    expect(averageLength([{ length: 28 }, { length: 29 }])).toBe(29);
    expect(averageLength([])).toBeNull();
  });
});
