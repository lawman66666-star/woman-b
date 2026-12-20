import type { Clock } from './clock';
import type { SqlDb } from './types';

// Each step changes the tables once, in order. Never edit a step after it ships:
// add a new one. The phone remembers the last step it ran (the data version).
export type Migration = { version: number; name: string; sql: string };

export const migrations: Migration[] = [
  {
    version: 1,
    name: 'profile and app settings',
    sql: `
      CREATE TABLE profile (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        language TEXT CHECK (language IN ('ar', 'en')),
        age_group TEXT CHECK (age_group IN ('under13', 'teen', 'adult')),
        cycle_length INTEGER,
        period_length INTEGER,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE app_setting (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        lock_enabled INTEGER NOT NULL DEFAULT 0 CHECK (lock_enabled IN (0, 1)),
        last_backup_date TEXT,
        data_version INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    name: 'first open answers',
    sql: `
      ALTER TABLE profile ADD COLUMN last_period_start TEXT;
      ALTER TABLE profile ADD COLUMN onboarded_at TEXT;
    `,
  },
  {
    version: 3,
    name: 'periods',
    sql: `
      CREATE TABLE period (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        start_date TEXT NOT NULL CHECK (start_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
        end_date TEXT CHECK (end_date IS NULL OR end_date >= start_date),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE UNIQUE INDEX period_start ON period (start_date);
      -- Only one period can be open (not ended) at a time.
      CREATE UNIQUE INDEX period_one_open ON period ((end_date IS NULL)) WHERE end_date IS NULL;
    `,
  },
  {
    version: 4,
    name: 'daily log',
    sql: `
      CREATE TABLE daily_log (
        date TEXT PRIMARY KEY CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
        bleeding TEXT CHECK (bleeding IN ('spotting', 'light', 'medium', 'heavy')),
        pain TEXT CHECK (pain IN ('none', 'mild', 'medium', 'strong')),
        symptoms TEXT NOT NULL DEFAULT '[]',
        mood TEXT CHECK (mood IN ('happy', 'calm', 'anxious', 'sad', 'irritable')),
        medicine TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `,
  },
  {
    version: 5,
    name: 'pregnancy pause',
    sql: `
      CREATE TABLE pregnancy_pause (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        start_date TEXT NOT NULL CHECK (start_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
        end_date TEXT CHECK (end_date IS NULL OR end_date >= start_date),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      -- Only one pause can be on at a time.
      CREATE UNIQUE INDEX pause_one_on ON pregnancy_pause ((end_date IS NULL)) WHERE end_date IS NULL;
    `,
  },
  {
    version: 6,
    name: 'ramadan make-up days',
    sql: `
      -- One row per Ramadan she changed something for. Days owed are computed from the log;
      -- her own numbers are kept here and always win.
      CREATE TABLE ramadan_year (
        hijri_year INTEGER PRIMARY KEY CHECK (hijri_year BETWEEN 1400 AND 1600),
        start_shift INTEGER NOT NULL DEFAULT 0 CHECK (start_shift BETWEEN -1 AND 1),
        end_shift INTEGER NOT NULL DEFAULT 0 CHECK (end_shift BETWEEN -1 AND 1),
        answers TEXT NOT NULL DEFAULT '{}',
        confirmed_days INTEGER CHECK (confirmed_days IS NULL OR confirmed_days BETWEEN 0 AND 30),
        suggested_at_confirm INTEGER,
        manual_days INTEGER NOT NULL DEFAULT 0 CHECK (manual_days BETWEEN 0 AND 30),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      -- Each day she made up, and the Ramadan it pays back. One per date.
      CREATE TABLE makeup_day (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hijri_year INTEGER NOT NULL CHECK (hijri_year BETWEEN 1400 AND 1600),
        date TEXT NOT NULL UNIQUE CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
        created_at TEXT NOT NULL
      );
    `,
  },
  {
    version: 7,
    name: 'health advice shown',
    sql: `
      -- The last day each health advice was shown, so it waits 30 days before showing again.
      CREATE TABLE advice_shown (
        advice_id TEXT PRIMARY KEY CHECK (advice_id IN ('longBleeding', 'noPeriod', 'shortCycles', 'longCycles')),
        shown_on TEXT NOT NULL CHECK (shown_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]')
      );
    `,
  },
  {
    version: 8,
    name: 'reminders',
    sql: `
      -- One row per reminder: on or off, and its time. The daily reminder has no time until she picks one.
      CREATE TABLE reminder_setting (
        kind TEXT PRIMARY KEY CHECK (kind IN ('periodLate', 'periodSoon', 'makeupLeft', 'dailyLog')),
        enabled INTEGER NOT NULL CHECK (enabled IN (0, 1)),
        hour INTEGER CHECK (hour IS NULL OR hour BETWEEN 0 AND 23),
        minute INTEGER NOT NULL DEFAULT 0 CHECK (minute BETWEEN 0 AND 59),
        CHECK (enabled = 0 OR hour IS NOT NULL)
      );
      INSERT INTO reminder_setting (kind, enabled, hour, minute) VALUES
        ('periodSoon', 1, 9, 0),
        ('periodLate', 1, 9, 0),
        ('makeupLeft', 1, 9, 0),
        ('dailyLog', 0, NULL, 0);
      -- She has read that reminder text can be seen on a locked phone.
      ALTER TABLE app_setting ADD COLUMN reminder_notice_seen INTEGER NOT NULL DEFAULT 0 CHECK (reminder_notice_seen IN (0, 1));
    `,
  },
  {
    version: 9,
    name: 'backup reminder',
    sql: `
      -- Adds the monthly backup reminder. SQLite cannot change a CHECK, so the table is rebuilt.
      CREATE TABLE reminder_setting_new (
        kind TEXT PRIMARY KEY CHECK (kind IN ('periodLate', 'periodSoon', 'makeupLeft', 'dailyLog', 'backup')),
        enabled INTEGER NOT NULL CHECK (enabled IN (0, 1)),
        hour INTEGER CHECK (hour IS NULL OR hour BETWEEN 0 AND 23),
        minute INTEGER NOT NULL DEFAULT 0 CHECK (minute BETWEEN 0 AND 59),
        CHECK (enabled = 0 OR hour IS NOT NULL)
      );
      INSERT INTO reminder_setting_new (kind, enabled, hour, minute) SELECT kind, enabled, hour, minute FROM reminder_setting;
      DROP TABLE reminder_setting;
      ALTER TABLE reminder_setting_new RENAME TO reminder_setting;
      INSERT INTO reminder_setting (kind, enabled, hour, minute) VALUES ('backup', 1, 9, 0);
    `,
  },
  {
    version: 10,
    name: 'AI helper',
    sql: `
      -- Her questions and the helper's answers. Kept on the phone only; she can delete them.
      CREATE TABLE ai_message (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        asked_at TEXT NOT NULL,
        question TEXT NOT NULL CHECK (length(question) BETWEEN 1 AND 2000),
        answer TEXT NOT NULL,
        sources TEXT NOT NULL DEFAULT '[]' -- JSON list of {title, url}
      );
      -- When she agreed that questions leave the phone, and which text she agreed to.
      CREATE TABLE ai_agreement (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        agreed_at TEXT NOT NULL,
        version INTEGER NOT NULL
      );
      -- Questions asked today. Kept with the phone settings, so deleting the history or restoring a backup does not reset it.
      ALTER TABLE app_setting ADD COLUMN ai_day TEXT;
      ALTER TABLE app_setting ADD COLUMN ai_count INTEGER NOT NULL DEFAULT 0 CHECK (ai_count >= 0);
    `,
  },
];

export const latestVersion = migrations.reduce((max, m) => Math.max(max, m.version), 0);

export class NewerDataError extends Error {
  constructor(found: number) {
    super(`Data version ${found} is newer than this app (${latestVersion}).`);
    this.name = 'NewerDataError';
  }
}

async function currentVersion(db: SqlDb): Promise<number> {
  const row = await db.getFirst<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}

// Brings the tables up to date, then makes sure the single profile and
// settings rows exist. Each step is all-or-nothing.
export async function migrate(db: SqlDb, now: Clock, steps: Migration[] = migrations): Promise<number> {
  const target = steps.reduce((max, m) => Math.max(max, m.version), 0);
  let version = await currentVersion(db);
  if (version > target) throw new NewerDataError(version);

  for (const step of [...steps].sort((a, b) => a.version - b.version)) {
    if (step.version <= version) continue;
    await db.transaction(async () => {
      await db.exec(step.sql);
      await db.exec(`PRAGMA user_version = ${step.version}`);
    });
    version = step.version;
  }

  const stamp = now();
  await db.run('INSERT OR IGNORE INTO profile (id, created_at, updated_at) VALUES (1, ?, ?)', [stamp, stamp]);
  await db.run(
    'INSERT OR IGNORE INTO app_setting (id, data_version, created_at, updated_at) VALUES (1, ?, ?, ?)',
    [version, stamp, stamp],
  );
  await db.run('UPDATE app_setting SET data_version = ? WHERE id = 1 AND data_version <> ?', [version, version]);
  return version;
}
