import { afterWrongCode, checkNewCode, hashCode, noTries, parseTries, shouldLockOnReturn, waitLeft } from '../lock';

// A small stand-in hash (FNV-1a); the phone uses SHA-256.
const sha = async (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h.toString(16);
};

describe('checkNewCode', () => {
  it('needs 4 to 8 digits, typed the same twice', () => {
    expect(checkNewCode('12a4', '12a4')).toEqual(['digitsOnly']);
    expect(checkNewCode('123', '123')).toEqual(['length']);
    expect(checkNewCode('123456789', '123456789')).toEqual(['length']);
    expect(checkNewCode('1234', '1235')).toEqual(['mismatch']);
    expect(checkNewCode('1234', '1234')).toEqual([]);
  });
});

describe('wrong codes', () => {
  it('5 wrong codes make her wait, and each wait is longer', () => {
    let t = noTries;
    const now = 1_000_000;
    for (let i = 0; i < 4; i++) t = afterWrongCode(t, now);
    expect(waitLeft(t, now)).toBe(0);
    t = afterWrongCode(t, now);
    expect(waitLeft(t, now)).toBe(30);
    expect(waitLeft(t, now + 30_000)).toBe(0);
    for (let i = 0; i < 5; i++) t = afterWrongCode(t, now + 31_000);
    expect(waitLeft(t, now + 31_000)).toBe(60);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 5; i++) t = afterWrongCode(t, now);
    expect(waitLeft(t, now)).toBe(900); // never more than 15 minutes
  });

  it('broken saved tries count as none', () => {
    expect(parseTries(null)).toEqual(noTries);
    expect(parseTries('nonsense')).toEqual(noTries);
    expect(parseTries('{"wrong":2,"rounds":1,"waitUntil":null}')).toEqual({ wrong: 2, rounds: 1, waitUntil: null });
  });
});

describe('locking again', () => {
  it('locks after 1 minute away', () => {
    expect(shouldLockOnReturn(null, 100_000)).toBe(false);
    expect(shouldLockOnReturn(0, 59_999)).toBe(false);
    expect(shouldLockOnReturn(0, 60_000)).toBe(true);
  });
});

describe('hashCode', () => {
  it('never returns the code, and depends on the salt', async () => {
    const a = await hashCode('1234', 'salt-a', sha);
    expect(a).not.toContain('1234');
    expect(a).toBe(await hashCode('1234', 'salt-a', sha));
    expect(a).not.toBe(await hashCode('1234', 'salt-b', sha));
    expect(a).not.toBe(await hashCode('1235', 'salt-a', sha));
  });
});
