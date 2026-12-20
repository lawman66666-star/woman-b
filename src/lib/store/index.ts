import { useStore } from 'zustand';

import { openAppDatabase } from '@/lib/db/open';
import { fakeAiService } from '@/lib/services/ai';

import { createAppStore, type AppState } from './appStore';

export { createAppStore, type AppState, type AskResult, type ErrorKey, type LoadStatus } from './appStore';

// The one store for the whole app.
export const appStore = createAppStore({ openDb: openAppDatabase, ai: fakeAiService });

export function useAppStore<T>(selector: (state: AppState) => T): T {
  return useStore(appStore, selector);
}
