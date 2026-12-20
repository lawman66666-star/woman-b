import { createStore } from 'zustand/vanilla';

import {
  appSettingsRepository,
  NewerDataError,
  profileRepository,
  systemClock,
  type AppSettings,
  type Clock,
  type Profile,
  type SqlDb,
} from '@/lib/db';
import type { Language } from '@/lib/i18n/languages';
import type { IsoDate } from '@/lib/rules/dates';
import { canUseApp, checkFirstAnswers, type AgeGroup, type FirstAnswers } from '@/lib/rules/onboarding';

// What screens can show. Error texts are translation keys, never health data.
export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';
export type ErrorKey = 'errors.loadFailed' | 'errors.newerData' | 'errors.saveFailed';

export type AppState = {
  status: LoadStatus;
  loadError: ErrorKey | null;
  saveError: ErrorKey | null;
  profile: Profile | null;
  settings: AppSettings | null;

  // Actions: the only way screens change data.
  load: () => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
  setLockEnabled: (enabled: boolean) => Promise<void>;
  setAgeGroup: (group: AgeGroup) => Promise<boolean>;
  completeOnboarding: (answers: FirstAnswers, today: IsoDate) => Promise<boolean>;
  clearSaveError: () => void;
};

export type StoreDeps = { openDb: () => Promise<SqlDb>; now?: Clock };

// The database is the source of truth. The store keeps a copy for the screens
// and changes it only after the database has saved.
export function createAppStore({ openDb, now = systemClock }: StoreDeps) {
  return createStore<AppState>()((set, get) => {
    async function save(task: (db: SqlDb) => Promise<Partial<AppState>>): Promise<boolean> {
      try {
        const db = await openDb();
        set({ ...(await task(db)), saveError: null });
        return true;
      } catch {
        set({ saveError: 'errors.saveFailed' });
        return false;
      }
    }

    return {
      status: 'idle',
      loadError: null,
      saveError: null,
      profile: null,
      settings: null,

      load: async () => {
        if (get().status === 'loading') return;
        set({ status: 'loading', loadError: null });
        try {
          const db = await openDb();
          const [profile, settings] = await Promise.all([
            profileRepository.get(db),
            appSettingsRepository.get(db),
          ]);
          set({ status: 'ready', profile, settings });
        } catch (error) {
          set({
            status: 'error',
            loadError: error instanceof NewerDataError ? 'errors.newerData' : 'errors.loadFailed',
          });
        }
      },

      setLanguage: async (language) => {
        await save(async (db) => ({ profile: await profileRepository.update(db, { language }, now) }));
      },

      setLockEnabled: async (enabled) => {
        await save(async (db) => ({ settings: await appSettingsRepository.update(db, { lockEnabled: enabled }, now) }));
      },

      // Under 13 is never saved: the app stops before anything is stored.
      setAgeGroup: async (group) => {
        if (!canUseApp(group)) return false;
        return save(async (db) => ({ profile: await profileRepository.update(db, { ageGroup: group }, now) }));
      },

      completeOnboarding: async (answers, today) => {
        const profile = get().profile;
        if (!profile?.ageGroup || !canUseApp(profile.ageGroup)) return false;
        if (checkFirstAnswers(answers, today).length > 0) return false;
        return save(async (db) => ({
          profile: await profileRepository.update(db, { ...answers, onboardedAt: now() }, now),
        }));
      },

      clearSaveError: () => set({ saveError: null }),
    };
  });
}

export type AppStore = ReturnType<typeof createAppStore>;
