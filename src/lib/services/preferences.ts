import Storage from 'expo-sqlite/kv-store';

// Small, non-health settings kept on the phone (for now only the language).
// The health record lives in the database from M3, not here.
export const preferences = {
  get(key: string): string | null {
    return Storage.getItemSync(key);
  },
  set(key: string, value: string): void {
    Storage.setItemSync(key, value);
  },
};
