// Web version (for testing in the browser): the browser's own local storage.
export const preferences = {
  get(key: string): string | null {
    try {
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      // Storage can be blocked in private browsing. The choice then lasts until reload.
    }
  },
};
