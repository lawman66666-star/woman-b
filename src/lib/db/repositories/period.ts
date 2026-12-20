import type { IsoDate } from '@/lib/rules/dates';
import type { SavedPeriod } from '@/lib/rules/periods';

import type { Clock } from '../clock';
import type { SqlDb } from '../types';

export type Period = SavedPeriod;
type Row = { id: number; start_date: IsoDate; end_date: IsoDate | null };

const toPeriod = (r: Row): Period => ({ id: r.id, start: r.start_date, end: r.end_date });

// Reads and writes the period table. The rules in lib/rules/periods check dates before this runs.
export const periodRepository = {
  async list(db: SqlDb): Promise<Period[]> {
    const rows = await db.getAll<Row>('SELECT id, start_date, end_date FROM period ORDER BY start_date DESC');
    return rows.map(toPeriod);
  },

  async add(db: SqlDb, dates: { start: IsoDate; end: IsoDate | null }, now: Clock): Promise<void> {
    const stamp = now();
    await db.run('INSERT INTO period (start_date, end_date, created_at, updated_at) VALUES (?, ?, ?, ?)', [
      dates.start,
      dates.end,
      stamp,
      stamp,
    ]);
  },

  async update(db: SqlDb, id: number, dates: { start: IsoDate; end: IsoDate | null }, now: Clock): Promise<void> {
    await db.run('UPDATE period SET start_date = ?, end_date = ?, updated_at = ? WHERE id = ?', [
      dates.start,
      dates.end,
      now(),
      id,
    ]);
  },

  async remove(db: SqlDb, id: number): Promise<void> {
    await db.run('DELETE FROM period WHERE id = ?', [id]);
  },

  // Deletes every period she logged. Cannot be undone.
  async removeAll(db: SqlDb): Promise<void> {
    await db.run('DELETE FROM period');
  },
};
