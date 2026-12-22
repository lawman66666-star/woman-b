import { router } from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';

import { LanguageSwitch } from '@/components/LanguageSwitch';
import { AdviceCard } from '@/components/home/AdviceCard';
import { PredictionCard } from '@/components/home/PredictionCard';
import { ProblemList } from '@/components/periods/ProblemList';
import { usePeriodMark } from '@/components/periods/usePeriodMark';
import { SaveErrorNotice } from '@/components/SaveErrorNotice';
import { Button, Card, Screen, StateView, Text } from '@/components/ui';
import { useFormatDate, useTranslation } from '@/lib/i18n';
import { daysBetween, localToday } from '@/lib/rules/dates';
import { forecast } from '@/lib/rules/prediction';
import { useAppStore } from '@/lib/store';

// Home: cycle day, next period range, one-tap start or end.
export default function Home() {
  const { t } = useTranslation();
  const format = useFormatDate();
  const [today] = useState(localToday);
  const status = useAppStore((s) => s.status);
  const periods = useAppStore((s) => s.periods);
  const profile = useAppStore((s) => s.profile);
  const pauses = useAppStore((s) => s.pauses);
  const { open, mark, busy, problems, saved } = usePeriodMark(today);

  const next = forecast({
    periods,
    answeredCycleLength: profile?.cycleLength ?? null,
    answeredLastPeriodStart: profile?.lastPeriodStart ?? null,
    pauses,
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
        ) : next.kind === 'paused' ? (
          <Card tone="surfaceSoft">
            <Text variant="heading">{t('home.pausedTitle')}</Text>
            <Text>{t('home.pausedSince', { date: format(next.since) })}</Text>
            <Button label={t('home.endPause')} variant="secondary" onPress={() => router.push('/pause')} />
          </Card>
        ) : next.kind === 'afterPause' ? (
          <Card tone="surfaceSoft">
            <Text>{t('home.afterPause')}</Text>
          </Card>
        ) : next.kind === 'ready' ? (
          <>
            <Card tone="surface">
              <Text variant="heading" center>
                {t('home.cycleDay', { day: next.prediction.cycleDay })}
              </Text>
            </Card>
            <PredictionCard prediction={next.prediction} />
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
        <AdviceCard today={today} />
        <ProblemList problems={problems} />
        {saved ? <Text accessibilityLiveRegion="polite">{t('periods.saved')}</Text> : null}
        <SaveErrorNotice />

        <Button
          label={t('log.logToday')}
          variant="secondary"
          onPress={() => router.push({ pathname: '/log/[date]', params: { date: 'today' } })}
        />
        <Button label={t('nav.calendar')} variant="secondary" onPress={() => router.push('/calendar')} />
        <Button label={t('nav.history')} variant="secondary" onPress={() => router.push('/history')} />
        <Button label={t('nav.helper')} variant="secondary" onPress={() => router.push('/helper')} />
        {/* Website only until booking opens: the stores refuse features that do not work yet. */}
        {Platform.OS === 'web' && profile?.ageGroup !== 'teen' ? (
          <Button label={t('nav.consultation')} onPress={() => router.push('/consultation')} />
        ) : null}
        <Button label={t('nav.report')} variant="secondary" onPress={() => router.push('/report')} />
        <Button label={t('nav.makeup')} variant="secondary" onPress={() => router.push('/makeup')} />
        <Button label={t('nav.reminders')} variant="secondary" onPress={() => router.push('/reminders')} />
        {next.kind !== 'paused' ? (
          <Button label={t('nav.pause')} variant="secondary" onPress={() => router.push('/pause')} />
        ) : null}
        <Button label={t('nav.settings')} variant="secondary" onPress={() => router.push('/settings')} />
      </StateView>

      <Text muted center variant="caption">
        {t('home.privacy')}
      </Text>
    </Screen>
  );
}
