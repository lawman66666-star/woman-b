import { useStore } from 'zustand';

import { openAppDatabase } from '@/lib/db/open';
import { aiHelperService } from '@/lib/services/ai';

import { createAppStore, type AppState } from './appStore';

export { createAppStore, type AppState, type AskResult, type ErrorKey, type LoadStatus } from './appStore';

// The one store for the whole app.
export const appStore = createAppStore({ openDb: openAppDatabase, ai: aiHelperService });

export function useAppStore<T>(selector: (state: AppState) => T): T {
  return useStore(appStore, selector);
}
