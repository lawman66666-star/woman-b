/** @jest-environment node */
import { latestVersion, migrate, NewerDataError, type Migration } from '../migrations';
import { appSettingsRepository } from '../repositories/appSettings';
import { createTestDb, fixedClock } from '../testing/sqljsDb';

const clock = fixedClock();

describe('migrations', () => {
  it('creates the tables and the single profile and settings rows', async () => {
    const db = await createTestDb();
    expect(await migrate(db, clock)).toBe(latestVersion);
    const profiles = await db.getAll('SELECT * FROM profile');
    expect(profiles).toHaveLength(1);
    const settings = await appSettingsRepository.get(db);
    expect(settings).toEqual({ lockEnabled: false, lastBackupDate: null, dataVersion: latestVersion, reminderNoticeSeen: false });
  });

  it('can run again safely without changing anything', async () => {
    const db = await createTestDb();
    await migrate(db, clock);
    await db.run("UPDATE profile SET language = 'en'");
    await migrate(db, clock);
    expect(await db.getAll('SELECT language FROM profile')).toEqual([{ language: 'en' }]);
  });

  it('refuses data saved by a newer app version, and changes nothing', async () => {
    const db = await createTestDb();
    await db.exec(`PRAGMA user_version = ${latestVersion + 1}`);
    await expect(migrate(db, clock)).rejects.toBeInstanceOf(NewerDataError);
  });

  it('undoes a step that fails half way', async () => {
    const db = await createTestDb();
    const broken: Migration[] = [
      { version: 1, name: 'ok', sql: 'CREATE TABLE profile (id INTEGER PRIMARY KEY, created_at TEXT, updated_at TEXT); CREATE TABLE app_setting (id INTEGER PRIMARY KEY, data_version INTEGER, created_at TEXT, updated_at TEXT);' },
      { version: 2, name: 'broken', sql: 'CREATE TABLE half (id INTEGER); THIS IS NOT SQL;' },
    ];
    await expect(migrate(db, clock, broken)).rejects.toThrow();
    const version = await db.getFirst<{ user_version: number }>('PRAGMA user_version');
    expect(version?.user_version).toBe(1);
    expect(await db.getAll("SELECT name FROM sqlite_master WHERE name = 'half'")).toEqual([]);
  });

  it('rejects values the tables do not allow', async () => {
    const db = await createTestDb();
    await migrate(db, clock);
    await expect(db.run("UPDATE profile SET language = 'fr'")).rejects.toThrow();
    await expect(db.run("INSERT INTO profile (id, created_at, updated_at) VALUES (2, 'x', 'x')")).rejects.toThrow();
  });
});
