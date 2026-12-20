import { lockAfterBackgroundMs, lockCodeLength, lockHashRounds, lockWaitSeconds, lockWrongTries } from './limits';

// App lock rules. Wrong codes only make her wait: nothing is ever deleted.
export type CodeProblem = 'digitsOnly' | 'length' | 'mismatch';
export type Tries = { wrong: number; rounds: number; waitUntil: number | null }; // waitUntil in ms
export const noTries: Tries = { wrong: 0, rounds: 0, waitUntil: null };

export function checkNewCode(code: string, confirm: string): CodeProblem[] {
  if (!/^[0-9]*$/.test(code)) return ['digitsOnly'];
  if (code.length < lockCodeLength.min || code.length > lockCodeLength.max) return ['length'];
  if (code !== confirm) return ['mismatch'];
  return [];
}

// Seconds she still has to wait, 0 when she can try.
export function waitLeft(tries: Tries, now: number): number {
  if (tries.waitUntil === null || tries.waitUntil <= now) return 0;
  return Math.ceil((tries.waitUntil - now) / 1000);
}

// After 5 wrong codes she waits; each wait is longer than the last.
export function afterWrongCode(tries: Tries, now: number): Tries {
  const wrong = tries.wrong + 1;
  if (wrong < lockWrongTries) return { ...tries, wrong };
  const rounds = tries.rounds + 1;
  const seconds = lockWaitSeconds[Math.min(rounds, lockWaitSeconds.length) - 1];
  return { wrong: 0, rounds, waitUntil: now + seconds * 1000 };
}

export function shouldLockOnReturn(leftAt: number | null, now: number): boolean {
  return leftAt !== null && now - leftAt >= lockAfterBackgroundMs;
}

// Salted hash, repeated many times. digest is SHA-256 on the phone, any hash in tests.
export async function hashCode(code: string, salt: string, digest: (text: string) => Promise<string>): Promise<string> {
  let hash = await digest(`${salt}:${code}`);
  for (let i = 1; i < lockHashRounds; i++) hash = await digest(`${salt}:${hash}`);
  return hash;
}

// Reads saved tries safely: anything broken counts as no tries.
export function parseTries(stored: string | null): Tries {
  try {
    const t = JSON.parse(stored ?? '') as Partial<Tries>;
    if (typeof t.wrong === 'number' && typeof t.rounds === 'number' && (t.waitUntil === null || typeof t.waitUntil === 'number')) {
      return { wrong: t.wrong, rounds: t.rounds, waitUntil: t.waitUntil };
    }
  } catch {
    // fall through
  }
  return noTries;
}
