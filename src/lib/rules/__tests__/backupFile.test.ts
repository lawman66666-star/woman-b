import { BackupError, backupDueDate, checkBackupPassword, decryptBackup, encryptBackup, type BackupPayload } from '../backupFile';

// Not random, but enough for tests: the phone uses real random bytes.
let seed = 1;
const random = (n: number) => Uint8Array.from({ length: n }, () => (seed = (seed * 48271) % 2147483647) & 255);

const payload: BackupPayload = {
  dataVersion: 9,
  createdAt: '2026-12-20T10:00:00.000Z',
  tables: { period: [{ id: 1, start_date: '2026-12-01', end_date: '2026-12-05', notes: null }] },
};

const reason = async (p: Promise<unknown>) => {
  try {
    await p;
    return 'none';
  } catch (e) {
    return e instanceof BackupError ? e.reason : 'other';
  }
};

describe('backup file', () => {
  it('opens with the right password and gives back the same data', async () => {
    const file = await encryptBackup(payload, 'my secret 123', random);
    expect(file).not.toContain('2026-12-01'); // no health data in plain text
    expect(await decryptBackup(file, 'my secret 123')).toEqual(payload);
  });

  it('a wrong password or a changed file opens nothing', async () => {
    const file = await encryptBackup(payload, 'my secret 123', random);
    expect(await reason(decryptBackup(file, 'my secret 124'))).toBe('wrongPassword');
    const env = JSON.parse(file);
    env.data = (env.data[0] === 'a' ? 'b' : 'a') + env.data.slice(1);
    expect(await reason(decryptBackup(JSON.stringify(env), 'my secret 123'))).toBe('wrongPassword');
  });

  it('tells apart other files, damaged files and newer files', async () => {
    expect(await reason(decryptBackup('hello', 'x'))).toBe('notBackup');
    expect(await reason(decryptBackup('{"app":"other"}', 'x'))).toBe('notBackup');
    const env = JSON.parse(await encryptBackup(payload, 'my secret 123', random));
    expect(await reason(decryptBackup(JSON.stringify({ ...env, format: 2 }), 'x'))).toBe('newer');
    expect(await reason(decryptBackup(JSON.stringify({ ...env, salt: 'zz' }), 'x'))).toBe('damaged');
  });
});

describe('checkBackupPassword', () => {
  it('needs 8 to 64 characters, typed the same twice', () => {
    expect(checkBackupPassword('short', 'short')).toBe('tooShort');
    expect(checkBackupPassword('x'.repeat(65), 'x'.repeat(65))).toBe('tooLong');
    expect(checkBackupPassword('long enough', 'long enougH')).toBe('mismatch');
    expect(checkBackupPassword('long enough', 'long enough')).toBeNull();
  });
});

describe('backupDueDate', () => {
  it('30 days after the last backup, or 7 days after the first open', () => {
    expect(backupDueDate('2026-12-01', '2026-01-01')).toBe('2026-12-31');
    expect(backupDueDate(null, '2026-12-20')).toBe('2026-12-27');
    expect(backupDueDate(null, null)).toBeNull();
  });
});
