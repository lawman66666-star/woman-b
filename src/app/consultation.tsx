import { router } from 'expo-router';

import { TrialBooking } from '@/components/consultation/TrialBooking';
import { goBack } from '@/components/goBack';
import { Button, Card, Screen, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { consultation } from '@/lib/rules/limits';
import { useAppStore } from '@/lib/store';

// A paid consultation with a doctor or a sharia specialist.
// Booking and payment are not connected yet, so the published app takes no money and no data.
// The trial booking shows only while developing.
export default function ConsultationScreen() {
  const { t } = useTranslation();
  const onboarded = useAppStore((s) => Boolean(s.profile?.onboardedAt));
  const adult = useAppStore((s) => s.profile?.ageGroup === 'adult');
  return (
    <Screen>
      <Button
        label={t('periods.back')}
        variant="secondary"
        onPress={() => goBack(onboarded ? '/' : '/welcome')}
      />
      <Text variant="title">{t('consultation.title')}</Text>
      <Card tone="surface">
        <Text variant="heading" center>
          {t('consultation.price', consultation)}
        </Text>
        <Text center>{t('consultation.once')}</Text>
      </Card>
      <Card tone="surfaceSoft">
        <Text variant="heading">{t('consultation.doctor.title')}</Text>
        <Text>{t('consultation.doctor.body')}</Text>
      </Card>
      <Card tone="surfaceSoft">
        <Text variant="heading">{t('consultation.scholar.title')}</Text>
        <Text>{t('consultation.scholar.body')}</Text>
      </Card>
      <Card tone="surface">
        <Text variant="heading">{t('consultation.closed.title')}</Text>
        <Text>{t('consultation.closed.body')}</Text>
      </Card>
      {__DEV__ && adult ? <TrialBooking /> : null}
      <Text>{t('consultation.notes', consultation)}</Text>
      <Button label={t('terms.title')} variant="secondary" onPress={() => router.push('/terms')} />
    </Screen>
  );
}
