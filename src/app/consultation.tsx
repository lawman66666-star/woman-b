import { router, useLocalSearchParams } from 'expo-router';

import { BookingResult } from '@/components/consultation/BookingResult';
import { ConsultBooking } from '@/components/consultation/ConsultBooking';
import { goBack } from '@/components/goBack';
import { Button, Card, Screen, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { consultation } from '@/lib/rules/limits';
import { useAppStore } from '@/lib/store';

// A paid consultation with a doctor or a sharia specialist.
// Booking pays on Tap's page through our Supabase function. Until booking opens (M25),
// the booking form shows only while developing, so the published app takes no money and no data.
// While developing, a visitor who has not finished setup (or is under 18) is told why there is no form.
export default function ConsultationScreen() {
  const { t } = useTranslation();
  const onboarded = useAppStore((s) => Boolean(s.profile?.onboardedAt));
  const adult = useAppStore((s) => s.profile?.ageGroup === 'adult');
  const { tap_id: tapId } = useLocalSearchParams<{ tap_id?: string }>();
  return (
    <Screen>
      <Button
        label={t('periods.back')}
        variant="secondary"
        onPress={() => goBack(onboarded ? '/' : '/welcome')}
      />
      <Text variant="title">{t('consultation.title')}</Text>
      {tapId ? <BookingResult tapId={tapId} /> : null}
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
      {!__DEV__ ? (
        <Card tone="surface">
          <Text variant="heading">{t('consultation.closed.title')}</Text>
          <Text>{t('consultation.closed.body')}</Text>
        </Card>
      ) : null}
      {__DEV__ && adult ? <ConsultBooking /> : null}
      {__DEV__ && !onboarded ? (
        <Card tone="accent">
          <Text variant="heading">{t('consultation.setup.title')}</Text>
          <Text>{t('consultation.setup.body')}</Text>
          <Button label={t('consultation.setup.button')} onPress={() => router.push('/welcome')} />
        </Card>
      ) : null}
      {__DEV__ && onboarded && !adult ? (
        <Card tone="accent">
          <Text>{t('consultation.adultOnly')}</Text>
        </Card>
      ) : null}
      <Text>{t('consultation.notes', consultation)}</Text>
      <Button label={t('terms.title')} variant="secondary" onPress={() => router.push('/terms')} />
    </Screen>
  );
}
