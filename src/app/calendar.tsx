import { router } from 'expo-router';
import { useState } from 'react';

import { PeriodCard } from '@/components/periods/PeriodCard';
import { DeleteAllPeriods } from '@/components/periods/DeleteAllPeriods';
import { ProblemList } from '@/components/periods/ProblemList';
import { usePeriodMark } from '@/components/periods/usePeriodMark';
import { goBack } from '@/components/goBack';
import { SaveErrorNotice } from '@/components/SaveErrorNotice';
import { Button, Card, MonthCalendar, Screen, StateView, Text } from '@/components/ui';
import { useFormatDate, useTranslation } from '@/lib/i18n';
import { addDays, localToday, type IsoDate } from '@/lib/rules/dates';
import { isPeriodDay, shouldAskIfEnded } from '@/lib/rules/periods';
import { useAppStore } from '@/lib/store';

// Calendar: mark a start or an end with one tap, see and edit past periods.
export default function CalendarScreen() {
  const { t } = useTranslation();
  const format = useFormatDate();
  const [today] = useState(localToday);
  const periods = useAppStore((s) => s.periods);
  const dailyLogs = useAppStore((s) => s.dailyLogs);
  const loggedDays = new Set(dailyLogs.map((l) => l.date));
  const status = useAppStore((s) => s.status);
  const { open, mark, busy, problems, saved, clear } = usePeriodMark(today);
  const [selected, setSelected] = useState<IsoDate | null>(null);

  const day = selected ?? today;

  async function markDay(date: IsoDate) {
    if (await mark(date)) setSelected(null);
  }

  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => goBack()} />
      <Text variant="title">{t('periods.title')}</Text>

      {open && shouldAskIfEnded(open, today) ? (
        <Card tone="accent">
          <Text variant="heading">{t('periods.askEndedTitle')}</Text>
          <Text>{t('periods.askEndedBody')}</Text>
          <Button
            label={t('periods.askEndedButton')}
            onPress={() => router.push({ pathname: '/period/[id]', params: { id: String(open.id) } })}
          />
        </Card>
      ) : null}

      <Button
        label={open ? t('periods.endedToday') : t('periods.startedToday')}
        onPress={() => markDay(today)}
        loading={busy && !selected}
        disabled={busy}
      />
      <Text muted>{t('periods.pickDayHint')}</Text>
      <Text muted>{t('log.dotHint')}</Text>

      <MonthCalendar
        selected={selected}
        onSelect={(d) => {
          setSelected(d);
          clear();
        }}
        minDate={addDays(today, -730)}
        maxDate={today}
        isMarked={(d) => isPeriodDay(d, periods, today)}
        markedLabel={t('periods.periodDay')}
        hasDot={(d) => loggedDays.has(d)}
        dotLabel={t('log.dayHasLog')}
      />

      {selected ? (
        <Button
          label={loggedDays.has(day) ? t('log.editDay', { date: format(day) }) : t('log.logDay', { date: format(day) })}
          variant="secondary"
          onPress={() => router.push({ pathname: '/log/[date]', params: { date: day } })}
        />
      ) : null}
      {selected ? (
        <Button
          label={open ? t('periods.endedOn', { date: format(day) }) : t('periods.startedOn', { date: format(day) })}
          variant="secondary"
          onPress={() => markDay(day)}
          loading={busy}
        />
      ) : null}

      <ProblemList problems={problems} />
      {saved ? <Text accessibilityLiveRegion="polite">{t('periods.saved')}</Text> : null}
      <SaveErrorNotice />

      <Text variant="heading">{t('periods.past')}</Text>
      <StateView status={status} isEmpty={periods.length === 0} emptyText={t('periods.empty')}>
        {periods.map((p) => (
          <PeriodCard key={p.id} period={p} today={today} />
        ))}
      </StateView>
      <DeleteAllPeriods />
    </Screen>
  );
}
