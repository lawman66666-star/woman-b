import { router } from 'expo-router';
import { useState } from 'react';

import { LanguageSwitch } from '@/components/LanguageSwitch';
import { PredictionCard } from '@/components/home/PredictionCard';
import { ProblemList } from '@/components/periods/ProblemList';
import { usePeriodMark } from '@/components/periods/usePeriodMark';
import { SaveErrorNotice } from '@/components/SaveErrorNotice';
import { Button, Card, Screen, StateView, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { daysBetween, localToday } from '@/lib/rules/dates';
import { predictNext } from '@/lib/rules/prediction';
import { useAppStore } from '@/lib/store';

// Home: cycle day, next period range, one-tap start or end.
export default function Home() {
  const { t } = useTranslation();
  const [today] = useState(localToday);
  const status = useAppStore((s) => s.status);
  const periods = useAppStore((s) => s.periods);
  const profile = useAppStore((s) => s.profile);
  const { open, mark, busy, problems, saved } = usePeriodMark(today);

  const prediction = predictNext({
    periods,
    answeredCycleLength: profile?.cycleLength ?? null,
    answeredLastPeriodStart: profile?.lastPeriodStart ?? null,
    today,
  });

  return (
    <Screen>
      <LanguageSwitch />
      <Text variant="title" center>
        {t('app.localName')}
      </Text>

      <StateView status={status}>
        {open ? (
          <Card tone="surface">
            <Text variant="heading" center>
              {t('home.periodDay', { day: daysBetween(open.start, today) + 1 })}
            </Text>
          </Card>
        ) : prediction ? (
          <>
            <Card tone="surface">
              <Text variant="heading" center>
                {t('home.cycleDay', { day: prediction.cycleDay })}
              </Text>
            </Card>
            <PredictionCard prediction={prediction} />
          </>
        ) : (
          <Card tone="surfaceSoft">
            <Text>{t('home.noData')}</Text>
          </Card>
        )}

        <Button
          label={open ? t('periods.endedToday') : t('periods.startedToday')}
          onPress={() => mark(today)}
          loading={busy}
        />
        <ProblemList problems={problems} />
        {saved ? <Text accessibilityLiveRegion="polite">{t('periods.saved')}</Text> : null}
        <SaveErrorNotice />

        <Button
          label={t('log.logToday')}
          variant="secondary"
          onPress={() => router.push({ pathname: '/log/[date]', params: { date: 'today' } })}
        />
        <Button label={t('nav.calendar')} variant="secondary" onPress={() => router.push('/calendar')} />
      </StateView>

      <Text muted center variant="caption">
        {t('home.privacy')}
      </Text>
    </Screen>
  );
}
