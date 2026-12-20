import { router } from 'expo-router';
import { useState } from 'react';

import { PeriodCard } from '@/components/periods/PeriodCard';
import { ProblemList } from '@/components/periods/ProblemList';
import { SaveErrorNotice } from '@/components/SaveErrorNotice';
import { Button, Card, MonthCalendar, Screen, StateView, Text } from '@/components/ui';
import { useFormatDate, useTranslation } from '@/lib/i18n';
import { addDays, localToday, type IsoDate } from '@/lib/rules/dates';
import { isPeriodDay, openPeriod, shouldAskIfEnded, type PeriodProblem } from '@/lib/rules/periods';
import { useAppStore } from '@/lib/store';

// Calendar: mark a start or an end with one tap, see and edit past periods.
export default function CalendarScreen() {
  const { t } = useTranslation();
  const format = useFormatDate();
  const [today] = useState(localToday);
  const periods = useAppStore((s) => s.periods);
  const status = useAppStore((s) => s.status);
  const addPeriod = useAppStore((s) => s.addPeriod);
  const updatePeriod = useAppStore((s) => s.updatePeriod);

  const [selected, setSelected] = useState<IsoDate | null>(null);
  const [problems, setProblems] = useState<PeriodProblem[]>([]);
  const [busy, setBusy] = useState(false);
  const [savedNote, setSavedNote] = useState(false);

  const open = openPeriod(periods);
  const day = selected ?? today;

  // With an open period the one-tap action is "ended", otherwise "started".
  async function mark(date: IsoDate) {
    setBusy(true);
    setSavedNote(false);
    const result = open
      ? await updatePeriod(open.id, { start: open.start, end: date }, today)
      : await addPeriod({ start: date, end: null }, today);
    setBusy(false);
    setProblems(result.problems);
    if (result.saved) {
      setSavedNote(true);
      setSelected(null);
    }
  }

  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => router.back()} />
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
        onPress={() => mark(today)}
        loading={busy && !selected}
        disabled={busy}
      />
      <Text muted>{t('periods.pickDayHint')}</Text>

      <MonthCalendar
        selected={selected}
        onSelect={(d) => {
          setSelected(d);
          setProblems([]);
          setSavedNote(false);
        }}
        minDate={addDays(today, -730)}
        maxDate={today}
        isMarked={(d) => isPeriodDay(d, periods, today)}
        markedLabel={t('periods.periodDay')}
      />

      {selected ? (
        <Button
          label={open ? t('periods.endedOn', { date: format(day) }) : t('periods.startedOn', { date: format(day) })}
          variant="secondary"
          onPress={() => mark(day)}
          loading={busy}
        />
      ) : null}

      <ProblemList problems={problems} />
      {savedNote ? <Text accessibilityLiveRegion="polite">{t('periods.saved')}</Text> : null}
      <SaveErrorNotice />

      <Text variant="heading">{t('periods.past')}</Text>
      <StateView status={status} isEmpty={periods.length === 0} emptyText={t('periods.empty')}>
        {periods.map((p) => (
          <PeriodCard key={p.id} period={p} today={today} />
        ))}
      </StateView>
    </Screen>
  );
}
