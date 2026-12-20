import type { IsoDate } from '@/lib/rules/dates';
import { parseSymptoms, type Bleeding, type DailyLog, type Mood, type Pain } from '@/lib/rules/dailyLog';

import type { Clock } from '../clock';
import type { SqlDb } from '../types';

type Row = {
  date: IsoDate;
  bleeding: Bleeding | null;
  pain: Pain | null;
  symptoms: string;
  mood: Mood | null;
  medicine: string;
  notes: string;
};

const toLog = (r: Row): DailyLog => ({
  date: r.date,
  bleeding: r.bleeding,
  pain: r.pain,
  symptoms: parseSymptoms(r.symptoms),
  mood: r.mood,
  medicine: r.medicine,
  notes: r.notes,
});

// One row per day. The rules in lib/rules/dailyLog check a day before this runs.
export const dailyLogRepository = {
  async list(db: SqlDb): Promise<DailyLog[]> {
    const rows = await db.getAll<Row>(
      'SELECT date, bleeding, pain, symptoms, mood, medicine, notes FROM daily_log ORDER BY date DESC',
    );
    return rows.map(toLog);
  },

  // Adds the day, or replaces what was saved for it.
  async save(db: SqlDb, log: DailyLog, now: Clock): Promise<void> {
    const stamp = now();
    await db.run(
      `INSERT INTO daily_log (date, bleeding, pain, symptoms, mood, medicine, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (date) DO UPDATE SET
         bleeding = excluded.bleeding, pain = excluded.pain, symptoms = excluded.symptoms,
         mood = excluded.mood, medicine = excluded.medicine, notes = excluded.notes,
         updated_at = excluded.updated_at`,
      [log.date, log.bleeding, log.pain, JSON.stringify(log.symptoms), log.mood, log.medicine, log.notes, stamp, stamp],
    );
  },

  async remove(db: SqlDb, date: IsoDate): Promise<void> {
    await db.run('DELETE FROM daily_log WHERE date = ?', [date]);
  },
};
