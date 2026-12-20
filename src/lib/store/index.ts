import { useStore } from 'zustand';

import { openAppDatabase } from '@/lib/db/open';

import { createAppStore, type AppState } from './appStore';

export { createAppStore, type AppState, type ErrorKey, type LoadStatus } from './appStore';

// The one store for the whole app.
export const appStore = createAppStore({ openDb: openAppDatabase });

export function useAppStore<T>(selector: (state: AppState) => T): T {
  return useStore(appStore, selector);
}
