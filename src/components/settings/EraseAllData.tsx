import { router } from 'expo-router';
import { useState } from 'react';

import { Button, Card, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { removeCode } from '@/lib/services/lock';
import { cancelAllReminders } from '@/lib/services/notifications';
import { useAppStore } from '@/lib/store';

// Deletes her whole record, only after a clear warning. Then the app starts again at the welcome screen.
export function EraseAllData() {
  const { t } = useTranslation();
  const periods = useAppStore((s) => s.periods.length);
  const logs = useAppStore((s) => s.dailyLogs.length);
  const eraseAllData = useAppStore((s) => s.eraseAllData);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function erase() {
    setBusy(true);
    setFailed(false);
    // The record goes first. The lock code and reminders are cleared only after it is gone.
    const ok = await eraseAllData();
    if (ok) {
      await Promise.all([removeCode().catch(() => undefined), cancelAllReminders().catch(() => undefined)]);
      return; // the app switches to the welcome screen by itself
    }
    setBusy(false);
    setFailed(true);
  }

  if (!asking) {
    return (
      <>
        <Button label={t('settings.erase.button')} variant="secondary" onPress={() => setAsking(true)} />
        {failed ? <Text accessibilityLiveRegion="polite">{t('settings.erase.failed')}</Text> : null}
      </>
    );
  }

  return (
    <Card tone="accent">
      <Text variant="heading">{t('settings.erase.title')}</Text>
      <Text>{t('settings.erase.periods', { count: periods })}</Text>
      <Text>{t('settings.erase.logs', { count: logs })}</Text>
      <Text>{t('settings.erase.also')}</Text>
      <Text>{t('settings.erase.kept')}</Text>
      <Text variant="heading">{t('settings.erase.noUndo')}</Text>
      <Button label={t('settings.erase.backupFirst')} variant="secondary" onPress={() => router.push('/backup')} />
      <Button label={t('settings.erase.confirm')} loading={busy} onPress={erase} />
      <Button label={t('settings.erase.cancel')} variant="secondary" onPress={() => setAsking(false)} />
      {failed ? <Text accessibilityLiveRegion="polite">{t('settings.erase.failed')}</Text> : null}
    </Card>
  );
}
