import { reminderKinds, type ReminderKind, type ReminderSetting } from '@/lib/rules/reminders';

import type { SqlDb } from '../types';

type Row = { kind: ReminderKind; enabled: number; hour: number | null; minute: number };

// Reads and writes reminder_setting: which reminders are on, and when.
export const reminderRepository = {
  async list(db: SqlDb): Promise<ReminderSetting[]> {
    const rows = await db.getAll<Row>('SELECT kind, enabled, hour, minute FROM reminder_setting');
    return rows
      .map((r) => ({ kind: r.kind, enabled: r.enabled === 1, hour: r.hour, minute: r.minute }))
      .sort((a, b) => reminderKinds.indexOf(a.kind) - reminderKinds.indexOf(b.kind));
  },

  async save(db: SqlDb, s: ReminderSetting): Promise<void> {
    await db.run('UPDATE reminder_setting SET enabled = ?, hour = ?, minute = ? WHERE kind = ?', [
      s.enabled ? 1 : 0,
      s.hour,
      s.minute,
      s.kind,
    ]);
  },
};
