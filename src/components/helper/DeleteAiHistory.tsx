import { useState } from 'react';

import { Button, Card, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { useAppStore } from '@/lib/store';

// Deletes every saved question and answer, only after a clear warning.
export function DeleteAiHistory() {
  const { t } = useTranslation();
  const count = useAppStore((s) => s.aiMessages.length);
  const deleteAiHistory = useAppStore((s) => s.deleteAiHistory);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  if (count === 0) return null;
  if (!asking) return <Button label={t('helper.deleteHistory.button')} variant="secondary" onPress={() => setAsking(true)} />;
  return (
    <Card tone="accent">
      <Text variant="heading">{t('helper.deleteHistory.title')}</Text>
      <Text>{t('helper.deleteHistory.warning', { count })}</Text>
      <Text>{t('helper.deleteHistory.kept')}</Text>
      <Button
        label={t('helper.deleteHistory.confirm')}
        loading={busy}
        onPress={async () => {
          setBusy(true);
          await deleteAiHistory();
          setBusy(false);
          setAsking(false);
        }}
      />
      <Button label={t('helper.deleteHistory.cancel')} variant="secondary" onPress={() => setAsking(false)} />
    </Card>
  );
}
