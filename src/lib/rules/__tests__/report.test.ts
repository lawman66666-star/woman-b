import type { DailyLog } from '../dailyLog';
import { buildReport, reportStart, type ReportInput } from '../report';

const log = (date: string, more: Partial<DailyLog> = {}): DailyLog => ({
  date,
  bleeding: null,
  pain: null,
  symptoms: [],
  mood: null,
  medicine: '',
  notes: '',
  ...more,
});

const base: ReportInput = {
  periods: [
    { start: '2026-06-01', end: '2026-06-05' }, // older than 3 months
    { start: '2026-09-25', end: '2026-09-29' },
    { start: '2026-10-23', end: '2026-10-27' },
    { start: '2026-11-20', end: '2026-11-24' },
    { start: '2026-12-18', end: null }, // still going
  ],
  pauses: [],
  logs: [
    log('2026-06-02', { notes: 'old note', bleeding: 'heavy' }),
    log('2026-10-24', { bleeding: 'medium', pain: 'strong', symptoms: ['cramps'], mood: 'sad', medicine: 'Ibuprofen', notes: 'bad day' }),
    log('2026-11-21', { bleeding: 'light', symptoms: ['cramps', 'headache'] }),
  ],
  months: 3,
  extras: { notes: false, medicine: false, mood: false },
  today: '2026-12-20',
};

describe('reportStart', () => {
  it('counts back whole months, and keeps short months valid', () => {
    expect(reportStart('2026-12-20', 3)).toBe('2026-09-21');
    expect(reportStart('2026-12-20', 12)).toBe('2025-12-21');
    expect(reportStart('2027-05-31', 3)).toBe('2027-03-01'); // 28 Feb + 1 day
  });
});

describe('buildReport', () => {
  it('a 3-month report has only the last 3 months', () => {
    const r = buildReport(base);
    expect(r.from).toBe('2026-09-21');
    expect(r.periods.map((p) => p.start)).toEqual(['2026-09-25', '2026-10-23', '2026-11-20', '2026-12-18']);
    expect(r.periods.at(-1)).toEqual({ start: '2026-12-18', end: null, length: 3 });
    expect(r.cycles.map((c) => c.length)).toEqual([28, 28, 28]);
    expect(r.averageCycle).toBe(28);
    expect(r.averagePeriod).toBe(5);
    expect(r.loggedDays).toBe(2);
    expect(r.bleeding).toEqual([
      { level: 'light', days: 1 },
      { level: 'medium', days: 1 },
    ]);
    expect(r.symptoms).toEqual([
      { symptom: 'cramps', days: 2 },
      { symptom: 'headache', days: 1 },
    ]);
  });

  it('notes, medicine and mood are missing until she ticks them', () => {
    expect(buildReport(base).extraDays).toEqual([]);
    expect(JSON.stringify(buildReport(base))).not.toMatch(/bad day|Ibuprofen|sad/);
    expect(buildReport({ ...base, extras: { notes: true, medicine: false, mood: false } }).extraDays).toEqual([
      { date: '2026-10-24', notes: 'bad day' },
    ]);
    expect(buildReport({ ...base, extras: { notes: true, medicine: true, mood: true } }).extraDays).toEqual([
      { date: '2026-10-24', mood: 'sad', medicine: 'Ibuprofen', notes: 'bad day' },
    ]);
  });

  it('a 12-month report reaches the older period and its note', () => {
    const r = buildReport({ ...base, months: 12, extras: { notes: true, medicine: false, mood: false } });
    expect(r.periods[0].start).toBe('2026-06-01');
    expect(r.extraDays.map((d) => d.date)).toEqual(['2026-06-02', '2026-10-24']);
  });

  it('never holds make-up days or Ramadan data', () => {
    expect(JSON.stringify(buildReport({ ...base, months: 12 }))).not.toMatch(/makeup|ramadan/i);
  });
});
