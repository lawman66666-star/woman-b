import type { AdviceId, AdviceShown } from '@/lib/rules/advice';
import type { IsoDate } from '@/lib/rules/dates';

import type { SqlDb } from '../types';

// Reads and writes advice_shown: only which advice and the day, never health data.
export const adviceRepository = {
  async list(db: SqlDb): Promise<AdviceShown[]> {
    const rows = await db.getAll<{ advice_id: AdviceId; shown_on: IsoDate }>('SELECT advice_id, shown_on FROM advice_shown');
    return rows.map((r) => ({ id: r.advice_id, date: r.shown_on }));
  },

  async markShown(db: SqlDb, ids: readonly AdviceId[], date: IsoDate): Promise<void> {
    for (const id of ids) {
      await db.run(
        'INSERT INTO advice_shown (advice_id, shown_on) VALUES (?, ?) ON CONFLICT (advice_id) DO UPDATE SET shown_on = excluded.shown_on',
        [id, date],
      );
    }
  },
};
