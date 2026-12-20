import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { reportPage } from '@/lib/rules/limits';

// The PDF is made on the phone and handed to the share menu. Nothing is uploaded.
export const reportFileSupported = Platform.OS === 'ios' || Platform.OS === 'android';

export async function makeAndShareReport(html: string, dialogTitle: string): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html, width: reportPage.width, height: reportPage.height });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available');
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle });
}
