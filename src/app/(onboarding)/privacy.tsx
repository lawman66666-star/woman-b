import { router } from 'expo-router';

import { StepHeader } from '@/components/StepHeader';
import { Button, Card, Screen, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';

// Screen 2: what is stored, where, and what happens if the phone is lost.
export default function Privacy() {
  const { t } = useTranslation();
  const sections = [
    ['privacyStoredTitle', 'privacyStored', 'surface'],
    ['privacyWhereTitle', 'privacyWhere', 'surfaceSoft'],
    ['privacyLostTitle', 'privacyLost', 'accent'],
    ['privacyDeleteTitle', 'privacyDelete', 'success'],
  ] as const;
  return (
    <Screen>
      <StepHeader current={2} total={3} />
      <Text variant="title">{t('onboarding.privacyTitle')}</Text>
      {sections.map(([title, body, tone]) => (
        <Card key={title} tone={tone}>
          <Text variant="heading">{t(`onboarding.${title}`)}</Text>
          <Text>{t(`onboarding.${body}`)}</Text>
        </Card>
      ))}
      <Button label={t('onboarding.privacyAgree')} onPress={() => router.push('/questions')} />
    </Screen>
  );
}
