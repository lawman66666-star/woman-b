import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

import { addDays, type IsoDate } from './dates';
import { backupFirstReminderDays, backupKdfRounds, backupPasswordLength, backupReminderDays } from './limits';

// The backup file: her data, locked with a password only she knows.
// Nobody can open it without the password, and nobody can recover the password.
export type BackupRow = Record<string, string | number | null>;
export type BackupPayload = { dataVersion: number; createdAt: string; tables: Record<string, BackupRow[]> };
export type BackupProblem = 'notBackup' | 'wrongPassword' | 'newer' | 'damaged';
export type PasswordProblem = 'tooShort' | 'tooLong' | 'mismatch';

export class BackupError extends Error {
  constructor(readonly reason: BackupProblem) {
    super(`Backup cannot be read: ${reason}`);
    this.name = 'BackupError';
  }
}

const FORMAT = 1;
const decoder = new TextDecoder();
type Envelope = { app: 'woman-b'; kind: 'backup'; format: number; kdf: 'pbkdf2-sha256'; rounds: number; salt: string; nonce: string; data: string };

export function checkBackupPassword(password: string, confirm: string): PasswordProblem | null {
  if (password.length < backupPasswordLength.min) return 'tooShort';
  if (password.length > backupPasswordLength.max) return 'tooLong';
  if (password !== confirm) return 'mismatch';
  return null;
}

const keyFor = (password: string, salt: Uint8Array, rounds: number) =>
  pbkdf2Async(sha256, utf8ToBytes(password), salt, { c: rounds, dkLen: 32 });
const header = (rounds: number, salt: string) => utf8ToBytes(`woman-b:backup:${FORMAT}:${rounds}:${salt}`);

// random(n) gives n random bytes (expo-crypto on the phone).
export async function encryptBackup(payload: BackupPayload, password: string, random: (n: number) => Uint8Array): Promise<string> {
  const salt = random(16);
  const nonce = random(24);
  const saltHex = bytesToHex(salt);
  const key = await keyFor(password, salt, backupKdfRounds);
  const data = xchacha20poly1305(key, nonce, header(backupKdfRounds, saltHex)).encrypt(utf8ToBytes(JSON.stringify(payload)));
  const envelope: Envelope = {
    app: 'woman-b',
    kind: 'backup',
    format: FORMAT,
    kdf: 'pbkdf2-sha256',
    rounds: backupKdfRounds,
    salt: saltHex,
    nonce: bytesToHex(nonce),
    data: bytesToHex(data),
  };
  return JSON.stringify(envelope);
}

const isHex = (v: unknown, length?: number): v is string =>
  typeof v === 'string' && /^([0-9a-f]{2})+$/.test(v) && (length === undefined || v.length === length);

// Opens a backup file. Throws BackupError; never returns half-read data.
export async function decryptBackup(fileText: string, password: string): Promise<BackupPayload> {
  let e: Partial<Envelope>;
  try {
    e = JSON.parse(fileText) as Partial<Envelope>;
  } catch {
    throw new BackupError('notBackup');
  }
  if (!e || e.app !== 'woman-b' || e.kind !== 'backup') throw new BackupError('notBackup');
  if (typeof e.format !== 'number' || e.format > FORMAT) throw new BackupError('newer');
  if (e.kdf !== 'pbkdf2-sha256' || typeof e.rounds !== 'number' || e.rounds < 1 || e.rounds > 10_000_000) throw new BackupError('damaged');
  if (!isHex(e.salt, 32) || !isHex(e.nonce, 48) || !isHex(e.data)) throw new BackupError('damaged');

  const key = await keyFor(password, hexToBytes(e.salt), e.rounds);
  let plain: Uint8Array;
  try {
    plain = xchacha20poly1305(key, hexToBytes(e.nonce), header(e.rounds, e.salt)).decrypt(hexToBytes(e.data));
  } catch {
    throw new BackupError('wrongPassword'); // a wrong password and a changed file look the same here
  }
  return parsePayload(decoder.decode(plain));
}

function parsePayload(text: string): BackupPayload {
  try {
    const p = JSON.parse(text) as Partial<BackupPayload>;
    if (typeof p.dataVersion !== 'number' || typeof p.createdAt !== 'string' || !p.tables || typeof p.tables !== 'object') throw 0;
    for (const rows of Object.values(p.tables)) {
      if (!Array.isArray(rows)) throw 0;
      for (const row of rows) {
        if (!row || typeof row !== 'object') throw 0;
        for (const v of Object.values(row)) if (v !== null && typeof v !== 'string' && typeof v !== 'number') throw 0;
      }
    }
    return p as BackupPayload;
  } catch {
    throw new BackupError('damaged');
  }
}

// When the monthly backup reminder is due: 30 days after the last backup,
// or 7 days after the first open if she has never saved one.
export function backupDueDate(lastBackup: IsoDate | null, firstOpen: IsoDate | null): IsoDate | null {
  if (lastBackup) return addDays(lastBackup, backupReminderDays);
  return firstOpen ? addDays(firstOpen, backupFirstReminderDays) : null;
}
