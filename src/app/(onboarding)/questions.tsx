import { useState } from 'react';
import { View } from 'react-native';

import { SaveErrorNotice } from '@/components/SaveErrorNotice';
import { StepHeader } from '@/components/StepHeader';
import { Button, Card, Checkbox, MonthCalendar, Screen, Stepper, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { localToday, type IsoDate } from '@/lib/rules/dates';
import { cycleLengthInput, defaultCycleLength, defaultPeriodLength, periodLengthInput } from '@/lib/rules/limits';
import { checkFirstAnswers, earliestLastPeriod } from '@/lib/rules/onboarding';
import { useAppStore } from '@/lib/store';
import { spacing } from '@/lib/theme';

// Screen 3: last period start, usual cycle length, usual period length.
// "I don't know" is always allowed.
export default function Questions() {
  const { t } = useTranslation();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const [today] = useState(localToday);

  const [date, setDate] = useState<IsoDate | null>(null);
  const [dateUnknown, setDateUnknown] = useState(false);
  const [cycle, setCycle] = useState(defaultCycleLength);
  const [cycleUnknown, setCycleUnknown] = useState(false);
  const [period, setPeriod] = useState(defaultPeriodLength);
  const [periodUnknown, setPeriodUnknown] = useState(false);
  const [busy, setBusy] = useState(false);

  const answers = {
    lastPeriodStart: dateUnknown ? null : date,
    cycleLength: cycleUnknown ? null : cycle,
    periodLength: periodUnknown ? null : period,
  };
  const problems = checkFirstAnswers(answers, today);
  const dateAnswered = dateUnknown || date !== null;
  const ready = dateAnswered && problems.length === 0;

  async function finish() {
    setBusy(true);
    await completeOnboarding(answers, today);
    setBusy(false); // on success the app moves to the home screen by itself
  }

  const stepperLabels = { decreaseLabel: t('onboarding.less'), increaseLabel: t('onboarding.more'), unit: t('onboarding.days') };

  return (
    <Screen>
      <StepHeader current={3} total={3} />
      <Text variant="title">{t('onboarding.questionsTitle')}</Text>
      <Text muted>{t('onboarding.questionsBody')}</Text>

      <Card tone="surfaceSoft">
        <Text variant="heading">{t('onboarding.lastPeriodQuestion')}</Text>
        <MonthCalendar
          selected={date}
          onSelect={setDate}
          minDate={earliestLastPeriod(today)}
          maxDate={today}
          disabled={dateUnknown}
        />
        <Checkbox label={t('onboarding.dontKnow')} checked={dateUnknown} onChange={setDateUnknown} />
      </Card>

      <Card tone="surfaceSoft">
        <Text variant="heading">{t('onboarding.cycleQuestion')}</Text>
        <Text muted variant="caption">
          {t('onboarding.cycleHint')}
        </Text>
        <Stepper
          {...stepperLabels}
          label={t('onboarding.cycleQuestion')}
          value={cycle}
          min={cycleLengthInput.min}
          max={cycleLengthInput.max}
          onChange={setCycle}
          disabled={cycleUnknown}
        />
        <Checkbox label={t('onboarding.dontKnow')} checked={cycleUnknown} onChange={setCycleUnknown} />
      </Card>

      <Card tone="surfaceSoft">
        <Text variant="heading">{t('onboarding.periodQuestion')}</Text>
        <Stepper
          {...stepperLabels}
          label={t('onboarding.periodQuestion')}
          value={period}
          min={periodLengthInput.min}
          max={periodLengthInput.max}
          onChange={setPeriod}
          disabled={periodUnknown}
        />
        <Checkbox label={t('onboarding.dontKnow')} checked={periodUnknown} onChange={setPeriodUnknown} />
      </Card>

      {problems.length > 0 ? (
        <View accessibilityRole="alert" style={{ gap: spacing.xs }}>
          {problems.map((p) => (
            <Text key={p}>{t(`onboarding.problem.${p}`)}</Text>
          ))}
        </View>
      ) : null}
      <SaveErrorNotice />
      <Button label={t('onboarding.finish')} onPress={finish} disabled={!ready} loading={busy} />
    </Screen>
  );
}
