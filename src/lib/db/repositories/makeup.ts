import type { IsoDate } from '@/lib/rules/dates';
import { parseAnswers, type MakeupDay, type RamadanYear } from '@/lib/rules/makeup';

import type { Clock } from '../clock';
import type { SqlDb } from '../types';

type YearRow = {
  hijri_year: number;
  start_shift: number;
  end_shift: number;
  answers: string;
  confirmed_days: number | null;
  suggested_at_confirm: number | null;
  manual_days: number;
};
type DayRow = { id: number; hijri_year: number; date: IsoDate };

const toYear = (r: YearRow): RamadanYear => ({
  hijriYear: r.hijri_year,
  startShift: r.start_shift,
  endShift: r.end_shift,
  answers: parseAnswers(r.answers),
  confirmedDays: r.confirmed_days,
  suggestedAtConfirm: r.suggested_at_confirm,
  manualDays: r.manual_days,
});

// Reads and writes ramadan_year and makeup_day. The rules in lib/rules/makeup check numbers first.
export const makeupRepository = {
  async listYears(db: SqlDb): Promise<RamadanYear[]> {
    const rows = await db.getAll<YearRow>(
      'SELECT hijri_year, start_shift, end_shift, answers, confirmed_days, suggested_at_confirm, manual_days FROM ramadan_year ORDER BY hijri_year',
    );
    return rows.map(toYear);
  },

  async saveYear(db: SqlDb, y: RamadanYear, now: Clock): Promise<void> {
    const stamp = now();
    await db.run(
      `INSERT INTO ramadan_year
         (hijri_year, start_shift, end_shift, answers, confirmed_days, suggested_at_confirm, manual_days, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (hijri_year) DO UPDATE SET
         start_shift = excluded.start_shift, end_shift = excluded.end_shift, answers = excluded.answers,
         confirmed_days = excluded.confirmed_days, suggested_at_confirm = excluded.suggested_at_confirm,
         manual_days = excluded.manual_days, updated_at = excluded.updated_at`,
      [
        y.hijriYear,
        y.startShift,
        y.endShift,
        JSON.stringify(y.answers),
        y.confirmedDays,
        y.suggestedAtConfirm,
        y.manualDays,
        stamp,
        stamp,
      ],
    );
  },

  async listDays(db: SqlDb): Promise<MakeupDay[]> {
    const rows = await db.getAll<DayRow>('SELECT id, hijri_year, date FROM makeup_day ORDER BY date DESC, id DESC');
    return rows.map((r) => ({ id: r.id, hijriYear: r.hijri_year, date: r.date }));
  },

  async addDay(db: SqlDb, hijriYear: number, date: IsoDate, now: Clock): Promise<void> {
    await db.run('INSERT INTO makeup_day (hijri_year, date, created_at) VALUES (?, ?, ?)', [hijriYear, date, now()]);
  },

  async removeDay(db: SqlDb, id: number): Promise<void> {
    await db.run('DELETE FROM makeup_day WHERE id = ?', [id]);
  },
};
