import type { Clock } from './clock';
import { migrate } from './migrations';
import type { SqlDb } from './types';

// Deletes her whole record: every table is removed, then made again, empty, as on the first open.
// If the phone stops half-way, the data version is 0, so the next open rebuilds the empty tables.
export async function eraseAll(db: SqlDb, now: Clock): Promise<void> {
  const tables = await db.getAll<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
  );
  await db.exec('PRAGMA foreign_keys = OFF;');
  try {
    await db.transaction(async () => {
      for (const { name } of tables) await db.exec(`DROP TABLE "${name}";`);
      await db.exec('PRAGMA user_version = 0;');
    });
  } finally {
    await db.exec('PRAGMA foreign_keys = ON;');
  }
  await migrate(db, now);
  await db.exec('VACUUM;'); // clears the space the old rows used inside the file
}
