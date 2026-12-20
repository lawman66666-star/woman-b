import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ProblemList } from '@/components/periods/ProblemList';
import { goBack } from '@/components/goBack';
import { SaveErrorNotice } from '@/components/SaveErrorNotice';
import { Button, Card, Checkbox, MonthCalendar, Screen, StateView, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { addDays, localToday, type IsoDate } from '@/lib/rules/dates';
import type { PeriodProblem } from '@/lib/rules/periods';
import { useAppStore } from '@/lib/store';

// Edit a past period: change its first and last day, or delete it.
export default function EditPeriod() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const periodId = Number(id);
  const period = useAppStore((s) => s.periods.find((p) => p.id === periodId) ?? null);
  const status = useAppStore((s) => s.status);

  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => goBack()} />
      <Text variant="title">{t('periods.editTitle')}</Text>
      <StateView status={status} isEmpty={!period} emptyText={t('periods.notFound')}>
        {/* key: a fresh form for each period */}
        {period ? <EditForm key={period.id} id={period.id} start={period.start} end={period.end} /> : null}
      </StateView>
    </Screen>
  );
}

function EditForm({ id, start: savedStart, end: savedEnd }: { id: number; start: IsoDate; end: IsoDate | null }) {
  const { t } = useTranslation();
  const updatePeriod = useAppStore((s) => s.updatePeriod);
  const deletePeriod = useAppStore((s) => s.deletePeriod);
  const [today] = useState(localToday);

  const [start, setStart] = useState(savedStart);
  const [end, setEnd] = useState<IsoDate | null>(savedEnd);
  const [stillGoing, setStillGoing] = useState(savedEnd === null);
  const [problems, setProblems] = useState<PeriodProblem[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function save() {
    setBusy(true);
    const result = await updatePeriod(id, { start, end: stillGoing ? null : end ?? start }, today);
    setBusy(false);
    setProblems(result.problems);
    if (result.saved) goBack();
  }

  async function remove() {
    setBusy(true);
    const ok = await deletePeriod(id);
    setBusy(false);
    if (ok) goBack();
  }

  const minDate = addDays(today, -730);
  return (
    <>
      <Text variant="heading">{t('periods.startQuestion')}</Text>
      <MonthCalendar selected={start} onSelect={setStart} minDate={minDate} maxDate={today} />

      <Text variant="heading">{t('periods.endQuestion')}</Text>
      <MonthCalendar
        selected={stillGoing ? null : end}
        onSelect={setEnd}
        minDate={start}
        maxDate={today}
        disabled={stillGoing}
      />
      <Checkbox label={t('periods.stillGoing')} checked={stillGoing} onChange={setStillGoing} />

      <ProblemList problems={problems} />
      <SaveErrorNotice />
      <Button label={t('periods.save')} onPress={save} loading={busy} disabled={!stillGoing && end === null} />

      {confirmDelete ? (
        <Card tone="accent">
          <Text>{t('periods.deleteWarning')}</Text>
          <Button label={t('periods.deleteConfirm')} onPress={remove} loading={busy} />
          <Button label={t('periods.deleteCancel')} variant="secondary" onPress={() => setConfirmDelete(false)} />
        </Card>
      ) : (
        <Button label={t('periods.delete')} variant="secondary" onPress={() => setConfirmDelete(true)} />
      )}
    </>
  );
}
