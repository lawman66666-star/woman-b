import { router } from 'expo-router';
import { useState } from 'react';

import { LanguageSwitch } from '@/components/LanguageSwitch';
import { SaveErrorNotice } from '@/components/SaveErrorNotice';
import { Button, Card, Grid, Screen, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';

// Temporary home screen for the first milestones. The real home comes in M7.
export default function Home() {
  const { t } = useTranslation();
  const [taps, setTaps] = useState(0);

  return (
    <Screen>
      <LanguageSwitch />
      <Text muted center variant="caption">
        {t('home.savedNote')}
      </Text>
      <SaveErrorNotice />

      <Text variant="title" center>
        {t('app.name')}
      </Text>
      <Text variant="heading" center>
        {t('app.localName')}
      </Text>

      <Card tone="success">
        <Text>{t('home.welcomeBack')}</Text>
      </Card>

      <Button label={t('nav.calendar')} onPress={() => router.push('/calendar')} />

      <Card>
        <Text variant="heading">{t('home.tagline')}</Text>
        <Text muted>{t('home.privacy')}</Text>
      </Card>

      <Grid>
        <Card tone="surfaceSoft">
          <Text>{t('home.expected')}</Text>
        </Card>
        <Card tone="accent">
          <Text>{t('home.symptoms')}</Text>
        </Card>
        <Card tone="success">
          <Text>{t('home.makeupDone')}</Text>
        </Card>
      </Grid>

      <Button label={t('home.tryButton', { count: taps })} onPress={() => setTaps((n) => n + 1)} />
      <Button label={t('home.reset')} variant="secondary" onPress={() => setTaps(0)} />
      <Button label={t('home.disabled')} disabled onPress={() => {}} />
    </Screen>
  );
}
