import { useState } from 'react';

import { Button, Card, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';

// Deletes every logged period, only after a clear warning.
export function DeleteAllPeriods() {
  const { t } = useTranslation();
  const count = useAppStore((s) => s.periods.length);
  const deleteAllPeriods = useAppStore((s) => s.deleteAllPeriods);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (done && count === 0) return <Text accessibilityLiveRegion="polite">{t('periods.deleteAll.done')}</Text>;
  if (count === 0) return null;
  if (!asking) return <Button label={t('periods.deleteAll.button')} variant="secondary" onPress={() => setAsking(true)} />;

  return (
    <Card tone="accent">
      <Text variant="heading">{t('periods.deleteAll.title')}</Text>
      <Text>{t('periods.deleteAll.warning', { count })}</Text>
      <Text>{t('periods.deleteAll.kept')}</Text>
      <Button
        label={t('periods.deleteAll.confirm')}
        loading={busy}
        onPress={async () => {
          setBusy(true);
          const ok = await deleteAllPeriods();
          setBusy(false);
          setAsking(false);
          setDone(ok);
        }}
      />
      <Button label={t('periods.deleteAll.cancel')} variant="secondary" onPress={() => setAsking(false)} />
    </Card>
  );
}
