import { keyPragma, planOpen } from '../encryption';

describe('planOpen', () => {
  it('stays plain without SQLCipher (web, Expo Go)', () => {
    expect(planOpen(false, true)).toBe('plain');
    expect(planOpen(false, false)).toBe('plain');
  });
  it('moves old data into the encrypted file once, then just opens it', () => {
    expect(planOpen(true, true)).toBe('moveToEncrypted');
    expect(planOpen(true, false)).toBe('encrypted');
  });
});

describe('keyPragma', () => {
  it('accepts only a 64-digit hex key', () => {
    expect(keyPragma('a'.repeat(64))).toBe(`"x'${'a'.repeat(64)}'"`);
    expect(() => keyPragma("abc'; DROP TABLE period; --")).toThrow();
    expect(() => keyPragma('A'.repeat(64))).toThrow();
  });
});
