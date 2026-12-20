import { useAppStore } from '@/lib/store';
import { useTranslation } from '@/lib/i18n';

import { Button, Card, Text } from './ui';

// Shows a short message when a change could not be saved.
export function SaveErrorNotice() {
  const { t } = useTranslation();
  const saveError = useAppStore((s) => s.saveError);
  const clear = useAppStore((s) => s.clearSaveError);
  if (!saveError) return null;
  return (
    <Card tone="accent">
      <Text accessibilityRole="alert">{t(saveError)}</Text>
      <Button label={t('common.dismiss')} variant="secondary" onPress={clear} />
    </Card>
  );
}
