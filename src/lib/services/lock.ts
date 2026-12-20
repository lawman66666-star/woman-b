import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { hashCode, noTries, parseTries, type Tries } from '@/lib/rules/lock';

// The lock code is kept only as a salted hash, in the phone's secure storage (Keychain / Keystore).
export const lockSupported = Platform.OS === 'ios' || Platform.OS === 'android';

const keys = { hash: 'lock.codeHash', salt: 'lock.salt', tries: 'lock.tries' };
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const sha256 = (text: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text);

export async function saveCode(code: string): Promise<void> {
  const salt = Array.from(Crypto.getRandomBytes(16), (b) => b.toString(16).padStart(2, '0')).join('');
  const hash = await hashCode(code, salt, sha256);
  await SecureStore.setItemAsync(keys.salt, salt, options);
  await SecureStore.setItemAsync(keys.hash, hash, options);
  await SecureStore.setItemAsync(keys.tries, JSON.stringify(noTries), options);
}

export async function hasCode(): Promise<boolean> {
  return (await SecureStore.getItemAsync(keys.hash, options)) !== null;
}

export async function codeMatches(code: string): Promise<boolean> {
  const [salt, hash] = await Promise.all([
    SecureStore.getItemAsync(keys.salt, options),
    SecureStore.getItemAsync(keys.hash, options),
  ]);
  if (!salt || !hash) return false;
  return (await hashCode(code, salt, sha256)) === hash;
}

export async function removeCode(): Promise<void> {
  await Promise.all(Object.values(keys).map((k) => SecureStore.deleteItemAsync(k, options)));
}

// Wrong tries are kept in secure storage too, so closing the app does not reset the wait.
export async function readTries(): Promise<Tries> {
  return parseTries(await SecureStore.getItemAsync(keys.tries, options));
}

export async function saveTries(tries: Tries): Promise<void> {
  await SecureStore.setItemAsync(keys.tries, JSON.stringify(tries), options);
}

// True when the phone has a fingerprint, face or its own passcode set up.
export async function phoneUnlockAvailable(): Promise<boolean> {
  if (!lockSupported) return false;
  return (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
}

// Fingerprint or face, or the phone's own passcode if those fail.
export async function unlockWithPhone(promptMessage: string, cancelLabel: string): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({ promptMessage, cancelLabel });
  return result.success;
}
