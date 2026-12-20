import { goBack } from '@/components/goBack';
import { BarList, Button, Card, Screen, StateView, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { parseIsoDate, type IsoDate } from '@/lib/rules/dates';
import { averageLength, cycleHistory, periodHistory, symptomCounts } from '@/lib/rules/history';
import { useAppStore } from '@/lib/store';

// History: cycle lengths, period lengths and her most common symptoms.
export default function HistoryScreen() {
  const { t } = useTranslation();
  const months = t('calendar.months', { returnObjects: true }) as string[];
  const status = useAppStore((s) => s.status);
  const periods = useAppStore((s) => s.periods);
  const pauses = useAppStore((s) => s.pauses);
  const dailyLogs = useAppStore((s) => s.dailyLogs);
  const cycles = cycleHistory(periods, pauses);
  const ended = periodHistory(periods);
  const symptoms = symptomCounts(dailyLogs);

  // "5 Dec": short enough for a chart row; the year is in the spoken label.
  const short = (d: IsoDate) => {
    const p = parseIsoDate(d)!;
    return `${p.day} ${months[p.month - 1]}`;
  };
  const days = (n: number) => t('periods.days', { count: n });
  const cycleAvg = averageLength(cycles);
  const periodAvg = averageLength(ended);

  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => goBack()} />
      <Text variant="title">{t('history.title')}</Text>
      <StateView status={status}>
        <Card tone="surfaceSoft">
          <Text variant="heading">{t('history.cycles')}</Text>
          <Text muted>{t('history.cyclesHint')}</Text>
          {cycles.length > 0 ? (
            <>
              <Text>{t('history.average', { value: days(cycleAvg!) })}</Text>
              <BarList
                bars={cycles.map((c) => ({
                  key: c.start,
                  label: short(c.start),
                  value: c.length,
                  valueLabel: days(c.length),
                }))}
              />
            </>
          ) : (
            <Text>{t('history.cyclesEmpty')}</Text>
          )}
        </Card>

        <Card tone="surface">
          <Text variant="heading">{t('history.periods')}</Text>
          {ended.length > 0 ? (
            <>
              <Text>{t('history.average', { value: days(periodAvg!) })}</Text>
              <BarList
                bars={ended.map((p) => ({
                  key: p.start,
                  label: short(p.start),
                  value: p.length,
                  valueLabel: days(p.length),
                }))}
              />
            </>
          ) : (
            <Text>{t('history.periodsEmpty')}</Text>
          )}
        </Card>

        <Card tone="accent">
          <Text variant="heading">{t('history.symptoms')}</Text>
          {symptoms.length > 0 ? (
            <BarList
              bars={symptoms.map((s) => ({
                key: s.symptom,
                label: t(`log.symptom.${s.symptom}`),
                value: s.days,
                valueLabel: days(s.days),
              }))}
            />
          ) : (
            <Text>{t('history.symptomsEmpty')}</Text>
          )}
        </Card>
      </StateView>
    </Screen>
  );
}
