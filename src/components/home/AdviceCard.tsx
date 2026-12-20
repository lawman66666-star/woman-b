import { useEffect, useState } from 'react';

import { Button, Card, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { adviceToRecord, adviceToShow, findAdvice } from '@/lib/rules/advice';
import type { IsoDate } from '@/lib/rules/dates';
import { adviceCycleRange } from '@/lib/rules/limits';
import { useAppStore } from '@/lib/store';

// Calm health advice on the home screen. Each advice shows for one day, then waits 30 days.
export function AdviceCard({ today }: { today: IsoDate }) {
  const { t } = useTranslation();
  const periods = useAppStore((s) => s.periods);
  const pauses = useAppStore((s) => s.pauses);
  const profile = useAppStore((s) => s.profile);
  const shown = useAppStore((s) => s.adviceShown);
  const markAdviceShown = useAppStore((s) => s.markAdviceShown);
  const [closed, setClosed] = useState(false);

  const visible = adviceToShow(
    findAdvice({
      periods,
      pauses,
      ageGroup: profile?.ageGroup ?? null,
      answeredLastPeriodStart: profile?.lastPeriodStart ?? null,
      today,
    }),
    shown,
    today,
  );
  const toRecord = adviceToRecord(visible, shown, today);
  const recordKey = toRecord.join(',');

  // Remember that it was shown today, so tomorrow it waits.
  useEffect(() => {
    if (recordKey) markAdviceShown(recordKey.split(',') as typeof toRecord, today);
  }, [recordKey, markAdviceShown, today]);

  if (closed || visible.length === 0) return null;
  const max = (profile?.ageGroup === 'teen' ? adviceCycleRange.teen : adviceCycleRange.adult).max;

  return (
    <Card tone="accent">
      <Text variant="heading">{t('advice.title')}</Text>
      {visible.map((id) => (
        <Text key={id}>{t(`advice.${id}`, { max })}</Text>
      ))}
      <Text muted>{t('advice.notDiagnosis')}</Text>
      <Button label={t('advice.ok')} variant="secondary" onPress={() => setClosed(true)} />
    </Card>
  );
}
