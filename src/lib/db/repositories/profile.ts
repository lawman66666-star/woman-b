import type { Language } from '@/lib/i18n/languages';
import type { IsoDate } from '@/lib/rules/dates';
import type { AgeGroup } from '@/lib/rules/onboarding';

import type { Clock } from '../clock';
import type { SqlDb, SqlParam } from '../types';

export type { AgeGroup };

export type Profile = {
  language: Language | null;
  ageGroup: AgeGroup | null;
  // Her own answers. null = "I don't know" (or not asked yet).
  lastPeriodStart: IsoDate | null;
  cycleLength: number | null;
  periodLength: number | null;
  // When she finished the first-open questions. null = not finished.
  onboardedAt: string | null;
};

type Row = {
  language: Language | null;
  age_group: AgeGroup | null;
  last_period_start: IsoDate | null;
  cycle_length: number | null;
  period_length: number | null;
  onboarded_at: string | null;
};

// App names → table columns. Only these can be changed.
const columns: Record<keyof Profile, keyof Row> = {
  language: 'language',
  ageGroup: 'age_group',
  lastPeriodStart: 'last_period_start',
  cycleLength: 'cycle_length',
  periodLength: 'period_length',
  onboardedAt: 'onboarded_at',
};

export const profileRepository = {
  async get(db: SqlDb): Promise<Profile> {
    const row = await db.getFirst<Row>(
      `SELECT ${Object.values(columns).join(', ')} FROM profile WHERE id = 1`,
    );
    if (!row) throw new Error('Profile row is missing');
    return {
      language: row.language,
      ageGroup: row.age_group,
      lastPeriodStart: row.last_period_start,
      cycleLength: row.cycle_length,
      periodLength: row.period_length,
      onboardedAt: row.onboarded_at,
    };
  },

  async update(db: SqlDb, patch: Partial<Profile>, now: Clock): Promise<Profile> {
    const keys = (Object.keys(patch) as (keyof Profile)[]).filter((k) => k in columns);
    if (keys.length > 0) {
      const sets = keys.map((k) => `${columns[k]} = ?`).join(', ');
      const values = keys.map((k) => (patch[k] ?? null) as SqlParam);
      await db.run(`UPDATE profile SET ${sets}, updated_at = ? WHERE id = 1`, [...values, now()]);
    }
    return profileRepository.get(db);
  },
};
