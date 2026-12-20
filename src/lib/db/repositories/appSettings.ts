import type { Clock } from '../clock';
import type { SqlDb } from '../types';

export type AppSettings = {
  lockEnabled: boolean;
  lastBackupDate: string | null; // YYYY-MM-DD
  dataVersion: number;
  reminderNoticeSeen: boolean;
};

type Row = { lock_enabled: number; last_backup_date: string | null; data_version: number; reminder_notice_seen: number };

export const appSettingsRepository = {
  async get(db: SqlDb): Promise<AppSettings> {
    const row = await db.getFirst<Row>(
      'SELECT lock_enabled, last_backup_date, data_version, reminder_notice_seen FROM app_setting WHERE id = 1',
    );
    if (!row) throw new Error('Settings row is missing');
    return {
      lockEnabled: row.lock_enabled === 1,
      lastBackupDate: row.last_backup_date,
      dataVersion: row.data_version,
      reminderNoticeSeen: row.reminder_notice_seen === 1,
    };
  },

  // The data version is set only by migrations, so it is not changeable here.
  async update(
    db: SqlDb,
    patch: Partial<Pick<AppSettings, 'lockEnabled' | 'lastBackupDate' | 'reminderNoticeSeen'>>,
    now: Clock,
  ): Promise<AppSettings> {
    const sets: string[] = [];
    const values: (string | number | null)[] = [];
    if (patch.lockEnabled !== undefined) {
      sets.push('lock_enabled = ?');
      values.push(patch.lockEnabled ? 1 : 0);
    }
    if (patch.reminderNoticeSeen !== undefined) {
      sets.push('reminder_notice_seen = ?');
      values.push(patch.reminderNoticeSeen ? 1 : 0);
    }
    if (patch.lastBackupDate !== undefined) {
      sets.push('last_backup_date = ?');
      values.push(patch.lastBackupDate);
    }
    if (sets.length > 0) {
      await db.run(`UPDATE app_setting SET ${sets.join(', ')}, updated_at = ? WHERE id = 1`, [...values, now()]);
    }
    return appSettingsRepository.get(db);
  },
};
