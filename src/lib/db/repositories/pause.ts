import type { IsoDate } from '@/lib/rules/dates';
import type { PauseDates, SavedPause } from '@/lib/rules/pause';

import type { Clock } from '../clock';
import type { SqlDb } from '../types';

export type Pause = SavedPause;
type Row = { id: number; start_date: IsoDate; end_date: IsoDate | null };

const toPause = (r: Row): Pause => ({ id: r.id, start: r.start_date, end: r.end_date });

// Reads and writes the pregnancy_pause table. The rules in lib/rules/pause check dates first.
export const pauseRepository = {
  async list(db: SqlDb): Promise<Pause[]> {
    const rows = await db.getAll<Row>('SELECT id, start_date, end_date FROM pregnancy_pause ORDER BY start_date DESC');
    return rows.map(toPause);
  },

  async add(db: SqlDb, dates: PauseDates, now: Clock): Promise<void> {
    const stamp = now();
    await db.run('INSERT INTO pregnancy_pause (start_date, end_date, created_at, updated_at) VALUES (?, ?, ?, ?)', [
      dates.start,
      dates.end,
      stamp,
      stamp,
    ]);
  },

  async update(db: SqlDb, id: number, dates: PauseDates, now: Clock): Promise<void> {
    await db.run('UPDATE pregnancy_pause SET start_date = ?, end_date = ?, updated_at = ? WHERE id = ?', [
      dates.start,
      dates.end,
      now(),
      id,
    ]);
  },

  async remove(db: SqlDb, id: number): Promise<void> {
    await db.run('DELETE FROM pregnancy_pause WHERE id = ?', [id]);
  },
};
