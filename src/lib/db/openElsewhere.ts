// On the web the browser lets only one window open the data file at a time.
// A second window gets this error. On a phone it does not happen.
export class OpenElsewhereError extends Error {
  constructor() {
    super('The data file is open in another window.');
    this.name = 'OpenElsewhereError';
  }
}

// The browser's own words for "another window holds this file".
export function isFileLockedError(error: unknown): boolean {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /createSyncAccessHandle|Access Handle|NoModificationAllowedError/i.test(text);
}
