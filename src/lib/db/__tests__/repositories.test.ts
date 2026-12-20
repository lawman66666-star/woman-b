/** @jest-environment node */
import { migrate } from '../migrations';
import { appSettingsRepository } from '../repositories/appSettings';
import { dailyLogRepository } from '../repositories/dailyLog';
import { profileRepository } from '../repositories/profile';
import { createTestDb, fixedClock } from '../testing/sqljsDb';

async function freshDb() {
  const db = await createTestDb();
  await migrate(db, fixedClock('2026-12-20T10:00:00.000Z'));
  return db;
}

describe('profile repository', () => {
  it('starts empty and saves only the fields given', async () => {
    const db = await freshDb();
    expect(await profileRepository.get(db)).toEqual({
      language: null,
      ageGroup: null,
      lastPeriodStart: null,
      cycleLength: null,
      periodLength: null,
      onboardedAt: null,
    });
    const later = fixedClock('2026-12-21T08:00:00.000Z');
    const saved = await profileRepository.update(db, { language: 'en', cycleLength: 30 }, later);
    expect(saved).toMatchObject({ language: 'en', cycleLength: 30, ageGroup: null });
    expect(await db.getFirst('SELECT updated_at FROM profile')).toEqual({ updated_at: '2026-12-21T08:00:00.000Z' });
  });
});

describe('app settings repository', () => {
  it('stores the lock as on or off', async () => {
    const db = await freshDb();
    const saved = await appSettingsRepository.update(db, { lockEnabled: true }, fixedClock());
    expect(saved.lockEnabled).toBe(true);
    expect(await db.getFirst('SELECT lock_enabled FROM app_setting')).toEqual({ lock_enabled: 1 });
  });
});

describe('daily log repository', () => {
  it('adds a day, replaces it, and removes it', async () => {
    const db = await freshDb();
    const clock = fixedClock('2026-12-20T10:00:00.000Z');
    const log = {
      date: '2026-12-19',
      bleeding: 'medium' as const,
      pain: 'mild' as const,
      symptoms: ['cramps' as const, 'tiredness' as const],
      mood: 'sad' as const,
      medicine: 'paracetamol',
      notes: 'rested',
    };
    await dailyLogRepository.save(db, log, clock);
    expect(await dailyLogRepository.list(db)).toEqual([log]);

    await dailyLogRepository.save(db, { ...log, bleeding: null, symptoms: [] }, clock);
    expect(await dailyLogRepository.list(db)).toEqual([{ ...log, bleeding: null, symptoms: [] }]);

    await dailyLogRepository.remove(db, '2026-12-19');
    expect(await dailyLogRepository.list(db)).toEqual([]);
  });

  it('the table refuses values outside the lists', async () => {
    const db = await freshDb();
    await expect(
      db.run("INSERT INTO daily_log (date, mood, created_at, updated_at) VALUES ('2026-12-01', 'angry', 'x', 'x')"),
    ).rejects.toThrow();
  });
});
