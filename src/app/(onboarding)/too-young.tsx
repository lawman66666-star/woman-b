import { router } from 'expo-router';

import { Button, Card, Screen, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';

// Under 13: a kind stop. Nothing has been saved.
export default function TooYoung() {
  const { t } = useTranslation();
  return (
    <Screen contentStyle={{ flexGrow: 1, justifyContent: 'center' }}>
      <Card tone="surfaceSoft">
        <Text variant="heading" center>
          {t('onboarding.tooYoungTitle')}
        </Text>
        <Text center>{t('onboarding.tooYoungBody')}</Text>
      </Card>
      <Button label={t('onboarding.tooYoungMistake')} variant="secondary" onPress={() => router.back()} />
    </Screen>
  );
}
