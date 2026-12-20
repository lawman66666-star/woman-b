import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { decryptBackup, encryptBackup, type BackupPayload } from '@/lib/rules/backupFile';
import type { IsoDate } from '@/lib/rules/dates';

// The backup file is made on the phone and handed to the share menu, so she chooses
// where to keep it (Files, a computer, email). Nothing is uploaded by the app.
export const backupSupported = Platform.OS === 'ios' || Platform.OS === 'android';

export async function saveBackupFile(payload: BackupPayload, password: string, today: IsoDate, dialogTitle: string): Promise<void> {
  const text = await encryptBackup(payload, password, (n) => Crypto.getRandomBytes(n));
  const file = new File(Paths.cache, `woman-b-backup-${today}.json`);
  file.create({ overwrite: true });
  await file.write(text);
  try {
    if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available');
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle });
  } finally {
    file.delete(); // the copy in the app cache is not needed after sharing
  }
}

// Lets her pick a backup file. Returns its text, or null if she cancelled.
export async function pickBackupFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (result.canceled || result.assets.length === 0) return null;
  const file = new File(result.assets[0].uri);
  try {
    return await file.text();
  } finally {
    file.delete();
  }
}

export { decryptBackup };
