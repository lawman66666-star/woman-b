import * as SQLite from 'expo-sqlite';

import { systemClock } from './clock';
import { migrate } from './migrations';
import { isFileLockedError, OpenElsewhereError } from './openElsewhere';
import type { SqlDb } from './types';

const DB_NAME = 'woman-b.db';

function adapt(db: SQLite.SQLiteDatabase): SqlDb {
  return {
    exec: (sql) => db.execAsync(sql),
    run: async (sql, params = []) => {
      await db.runAsync(sql, params);
    },
    getFirst: (sql, params = []) => db.getFirstAsync(sql, params),
    getAll: (sql, params = []) => db.getAllAsync(sql, params),
    transaction: (task) => db.withTransactionAsync(task),
  };
}

let opening: Promise<SqlDb> | null = null;

// Opens the database on the phone once and brings its tables up to date.
// The health record never leaves this file. (Encryption comes in M15.)
export function openAppDatabase(): Promise<SqlDb> {
  if (!opening) {
    opening = (async () => {
      const raw = await SQLite.openDatabaseAsync(DB_NAME);
      await raw.execAsync('PRAGMA foreign_keys = ON;');
      const db = adapt(raw);
      await migrate(db, systemClock);
      return db;
    })().catch((error) => {
      opening = null; // let "try again" really try again
      throw isFileLockedError(error) ? new OpenElsewhereError() : error;
    });
  }
  return opening;
}
