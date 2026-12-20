import { isFileLockedError } from '../openElsewhere';

describe('isFileLockedError', () => {
  it('spots the browser message for a file open in another window', () => {
    const real =
      "Failed to execute 'createSyncAccessHandle' on 'FileSystemFileHandle': Access Handles cannot be created if there is another open Access Handle or Writable stream associated with the same file.";
    expect(isFileLockedError(new Error(real))).toBe(true);
    expect(isFileLockedError(real)).toBe(true);
  });

  it('leaves other problems alone', () => {
    expect(isFileLockedError(new Error('disk problem'))).toBe(false);
  });
});
