import { checkPeriod, isPeriodDay, openPeriod, periodLength, shouldAskIfEnded, sortPeriods, type SavedPeriod } from '../periods';

const today = '2026-12-20';
const saved: SavedPeriod[] = [
  { id: 1, start: '2026-10-01', end: '2026-10-05' },
  { id: 2, start: '2026-11-01', end: '2026-11-06' },
];

describe('checking a period', () => {
  it('accepts a period that does not touch the others', () => {
    expect(checkPeriod({ start: '2026-12-01', end: '2026-12-05' }, saved, today)).toEqual([]);
    expect(checkPeriod({ start: '2026-12-18', end: null }, saved, today)).toEqual([]);
  });

  it('refuses future dates', () => {
    expect(checkPeriod({ start: '2026-12-21', end: null }, saved, today)).toEqual(['startInFuture']);
    expect(checkPeriod({ start: '2026-12-18', end: '2026-12-22' }, saved, today)).toEqual(['endInFuture']);
  });

  it('refuses an end before the start', () => {
    expect(checkPeriod({ start: '2026-12-10', end: '2026-12-08' }, saved, today)).toEqual(['endBeforeStart']);
  });

  it('refuses two periods that overlap, even by one day', () => {
    expect(checkPeriod({ start: '2026-11-06', end: '2026-11-08' }, saved, today)).toEqual(['overlaps']);
    expect(checkPeriod({ start: '2026-09-28', end: '2026-10-01' }, saved, today)).toEqual(['overlaps']);
    expect(checkPeriod({ start: '2026-09-20', end: '2026-11-20' }, saved, today)).toEqual(['overlaps']);
  });

  it('counts an open period up to today', () => {
    const withOpen: SavedPeriod[] = [...saved, { id: 3, start: '2026-12-15', end: null }];
    expect(checkPeriod({ start: '2026-12-19', end: '2026-12-20' }, withOpen, today)).toEqual(['overlaps']);
    expect(checkPeriod({ start: '2026-12-01', end: null }, withOpen, today)).toEqual(['anotherStillOpen', 'overlaps']);
  });

  it('lets her edit a period without clashing with itself', () => {
    expect(checkPeriod({ start: '2026-11-02', end: '2026-11-07' }, saved, today, 2)).toEqual([]);
  });
});

describe('period helpers', () => {
  it('finds the open period and asks after 10 days, never earlier', () => {
    const open = { start: '2026-12-11', end: null };
    expect(openPeriod([...saved, { id: 3, ...open }])?.id).toBe(3);
    expect(shouldAskIfEnded(open, '2026-12-20')).toBe(false); // day 10
    expect(shouldAskIfEnded(open, '2026-12-21')).toBe(true); // day 11
    expect(shouldAskIfEnded(saved[0], today)).toBe(false);
  });

  it('marks period days and counts length with both ends', () => {
    expect(isPeriodDay('2026-10-05', saved, today)).toBe(true);
    expect(isPeriodDay('2026-10-06', saved, today)).toBe(false);
    expect(periodLength(saved[0], today)).toBe(5);
    expect(periodLength({ start: '2026-12-18', end: null }, today)).toBe(3);
  });

  it('sorts newest first', () => {
    expect(sortPeriods(saved).map((p) => p.id)).toEqual([2, 1]);
  });
});
