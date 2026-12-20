import type { Language } from '@/lib/i18n/languages';

import type { Clock } from '../clock';
import type { SqlDb, SqlParam } from '../types';

export type AgeGroup = 'under13' | 'teen' | 'adult';

export type Profile = {
  language: Language | null;
  ageGroup: AgeGroup | null;
  cycleLength: number | null;
  periodLength: number | null;
};

type Row = {
  language: Language | null;
  age_group: AgeGroup | null;
  cycle_length: number | null;
  period_length: number | null;
};

// App names → table columns. Only these can be changed.
const columns: Record<keyof Profile, keyof Row> = {
  language: 'language',
  ageGroup: 'age_group',
  cycleLength: 'cycle_length',
  periodLength: 'period_length',
};

export const profileRepository = {
  async get(db: SqlDb): Promise<Profile> {
    const row = await db.getFirst<Row>(
      'SELECT language, age_group, cycle_length, period_length FROM profile WHERE id = 1',
    );
    if (!row) throw new Error('Profile row is missing');
    return {
      language: row.language,
      ageGroup: row.age_group,
      cycleLength: row.cycle_length,
      periodLength: row.period_length,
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
