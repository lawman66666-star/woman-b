import type { BackupRow } from '@/lib/rules/backupFile';

import type { SqlDb } from '../types';

// Settings that belong to this phone (lock, notices) are not in a backup and are not replaced.
const deviceOnly = new Set(['app_setting']);

async function tableNames(db: SqlDb): Promise<string[]> {
  const rows = await db.getAll<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  );
  return rows.map((r) => r.name).filter((n) => !deviceOnly.has(n));
}

export const backupRepository = {
  // Every row of every table of her record.
  async exportAll(db: SqlDb): Promise<Record<string, BackupRow[]>> {
    const out: Record<string, BackupRow[]> = {};
    for (const name of await tableNames(db)) out[name] = await db.getAll<BackupRow>(`SELECT * FROM "${name}"`);
    return out;
  },

  // Replaces her record with the backup, all or nothing: if anything fails, nothing changes.
  // Only tables and columns this app knows are used; newer columns keep their defaults.
  async replaceAll(db: SqlDb, tables: Record<string, BackupRow[]>): Promise<void> {
    const names = await tableNames(db);
    const columns = new Map<string, Set<string>>();
    for (const name of names) {
      const info = await db.getAll<{ name: string }>(`PRAGMA table_info("${name}")`);
      columns.set(name, new Set(info.map((c) => c.name)));
    }
    await db.exec('PRAGMA foreign_keys = OFF;');
    try {
      await db.transaction(async () => {
        for (const name of names) await db.run(`DELETE FROM "${name}"`);
        for (const name of names) {
          const known = columns.get(name)!;
          for (const row of tables[name] ?? []) {
            const cols = Object.keys(row).filter((c) => known.has(c));
            if (cols.length === 0) continue;
            await db.run(
              `INSERT INTO "${name}" (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
              cols.map((c) => row[c]),
            );
          }
        }
        const broken = await db.getAll('PRAGMA foreign_key_check');
        if (broken.length > 0) throw new Error('The backup has rows that do not fit together');
      });
    } finally {
      await db.exec('PRAGMA foreign_keys = ON;');
    }
  },
};
