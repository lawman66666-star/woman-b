// How the phone database is opened (M15). Pure, so it can be tested without a phone.
// - plain: no SQLCipher in this app build (web, Expo Go). Same as before M15.
// - encrypted: open the encrypted file with the key.
// - moveToEncrypted: an old plain file has her data: copy it into the encrypted file first,
//   check the copy, and only then delete the plain file. Nothing is lost if this stops half way.
export type OpenPlan = 'plain' | 'encrypted' | 'moveToEncrypted';

export function planOpen(cipherAvailable: boolean, plainHasData: boolean): OpenPlan {
  if (!cipherAvailable) return 'plain';
  return plainHasData ? 'moveToEncrypted' : 'encrypted';
}

// The key as SQLCipher wants a raw 256-bit key: x'<64 hex digits>'. Anything else is refused.
export function keyPragma(hexKey: string): string {
  if (!/^[0-9a-f]{64}$/.test(hexKey)) throw new Error('Bad database key');
  return `"x'${hexKey}'"`;
}
