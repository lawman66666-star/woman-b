import { router } from 'expo-router';

import { goBack } from '@/components/goBack';
import { Button, Card, Screen, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { proConsultation } from '@/lib/rules/limits';
import { useAppStore } from '@/lib/store';

// PRO: a paid consultation with a doctor or a sharia specialist.
// Booking and payment are not connected yet, so this page takes no money and no data.
export default function ProScreen() {
  const { t } = useTranslation();
  const onboarded = useAppStore((s) => Boolean(s.profile?.onboardedAt));
  return (
    <Screen>
      <Button
        label={t('periods.back')}
        variant="secondary"
        onPress={() => goBack(onboarded ? '/' : '/welcome')}
      />
      <Text variant="title">{t('pro.title')}</Text>
      <Card tone="surface">
        <Text variant="heading" center>
          {t('pro.price', proConsultation)}
        </Text>
        <Text center>{t('pro.once')}</Text>
      </Card>
      <Card tone="surfaceSoft">
        <Text variant="heading">{t('pro.doctor.title')}</Text>
        <Text>{t('pro.doctor.body')}</Text>
      </Card>
      <Card tone="surfaceSoft">
        <Text variant="heading">{t('pro.scholar.title')}</Text>
        <Text>{t('pro.scholar.body')}</Text>
      </Card>
      <Card tone="surface">
        <Text variant="heading">{t('pro.closed.title')}</Text>
        <Text>{t('pro.closed.body')}</Text>
      </Card>
      <Text>{t('pro.notes', proConsultation)}</Text>
      <Button label={t('terms.title')} variant="secondary" onPress={() => router.push('/terms')} />
    </Screen>
  );
}
