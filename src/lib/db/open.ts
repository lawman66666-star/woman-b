import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

import { systemClock } from './clock';
import { keyPragma, planOpen } from './encryption';
import { migrate } from './migrations';
import { isFileLockedError, OpenElsewhereError } from './openElsewhere';
import type { SqlDb } from './types';

const PLAIN_DB = 'woman-b.db'; // before M15, and on web and in Expo Go
const SECURE_DB = 'woman-b-secure.db'; // encrypted with SQLCipher
const KEY_NAME = 'db.key';
const keyOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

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

// The database key: 32 random bytes, made once, kept only in the phone's secure storage.
// It is "this device only", so a phone cloud backup cannot open the file.
async function databaseKey(): Promise<string> {
  const saved = await SecureStore.getItemAsync(KEY_NAME, keyOptions);
  if (saved) return saved;
  const key = Array.from(Crypto.getRandomBytes(32), (b) => b.toString(16).padStart(2, '0')).join('');
  await SecureStore.setItemAsync(KEY_NAME, key, keyOptions);
  return key;
}

async function openEncrypted(key: string): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(SECURE_DB);
  await db.execAsync(`PRAGMA key = ${keyPragma(key)};`); // must be the first statement
  return db;
}

async function userVersion(db: SQLite.SQLiteDatabase, schema = 'main'): Promise<number> {
  return (await db.getFirstAsync<{ user_version: number }>(`PRAGMA ${schema}.user_version`))?.user_version ?? 0;
}

// Copies the old plain file into the encrypted one, checks the copy, then deletes the plain file.
async function moveToEncrypted(key: string): Promise<void> {
  await SQLite.deleteDatabaseAsync(SECURE_DB).catch(() => undefined); // a half-made copy from an earlier try
  const plain = await SQLite.openDatabaseAsync(PLAIN_DB);
  const securePath = plain.databasePath.replace(/[^/\\]+$/, SECURE_DB);
  const version = await userVersion(plain);
  await plain.execAsync(`ATTACH DATABASE '${securePath.replace(/'/g, "''")}' AS secure KEY ${keyPragma(key)};`);
  await plain.execAsync(`SELECT sqlcipher_export('secure'); PRAGMA secure.user_version = ${version};`);
  const copied = await userVersion(plain, 'secure');
  await plain.execAsync('DETACH DATABASE secure;');
  await plain.closeAsync();
  if (copied !== version) throw new Error('The encrypted copy is not complete');
  await SQLite.deleteDatabaseAsync(PLAIN_DB);
}

// Does the old plain file hold her data? An empty or missing file does not count.
async function plainHasData(): Promise<boolean> {
  const plain = await SQLite.openDatabaseAsync(PLAIN_DB);
  const version = await userVersion(plain);
  await plain.closeAsync();
  if (version === 0) await SQLite.deleteDatabaseAsync(PLAIN_DB).catch(() => undefined);
  return version > 0;
}

async function openRaw(): Promise<SQLite.SQLiteDatabase> {
  if (Platform.OS === 'web') return SQLite.openDatabaseAsync(PLAIN_DB);
  const key = await databaseKey();
  const secure = await openEncrypted(key);
  const cipher = await secure.getFirstAsync<{ cipher_version: string }>('PRAGMA cipher_version');
  if (!cipher) {
    // This app build has no SQLCipher (Expo Go): keep the plain file, as before.
    await secure.closeAsync();
    await SQLite.deleteDatabaseAsync(SECURE_DB).catch(() => undefined);
    return SQLite.openDatabaseAsync(PLAIN_DB);
  }
  const plan = planOpen(true, await plainHasData());
  if (plan === 'moveToEncrypted') {
    await secure.closeAsync();
    await moveToEncrypted(key);
    return openEncrypted(key);
  }
  return secure;
}

let opening: Promise<SqlDb> | null = null;

// Opens the database on the phone once and brings its tables up to date.
// The health record never leaves this file, and in a build with SQLCipher the file is encrypted.
export function openAppDatabase(): Promise<SqlDb> {
  if (!opening) {
    opening = (async () => {
      const raw = await openRaw();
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
