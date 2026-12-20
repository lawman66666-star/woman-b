import { useState } from 'react';
import { View } from 'react-native';

import { goBack } from '@/components/goBack';
import { SaveErrorNotice } from '@/components/SaveErrorNotice';
import { Button, Card, MonthCalendar, Screen, StateView, Text } from '@/components/ui';
import { useFormatDate, useTranslation } from '@/lib/i18n';
import { addDays, localToday, type IsoDate } from '@/lib/rules/dates';
import { activePause, type PauseProblem, type SavedPause } from '@/lib/rules/pause';
import { useAppStore } from '@/lib/store';
import { spacing } from '@/lib/theme';

// Pause predictions during pregnancy, and end the pause at any time.
// PRD: neutral words, and the app never asks why a pause ends.
export default function PauseScreen() {
  const { t } = useTranslation();
  const [today] = useState(localToday);
  const status = useAppStore((s) => s.status);
  const pauses = useAppStore((s) => s.pauses);
  const on = activePause(pauses);
  const past = pauses.filter((p) => p.end !== null);

  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => goBack()} />
      <Text variant="title">{t('pause.title')}</Text>
      <StateView status={status}>
        {/* key: a fresh form after starting or ending a pause */}
        {on ? <EndForm key={`end-${on.id}`} pause={on} today={today} /> : <StartForm key="start" today={today} />}
        {past.length > 0 ? (
          <>
            <Text variant="heading">{t('pause.past')}</Text>
            {past.map((p) => (
              <PastPause key={p.id} pause={p} />
            ))}
          </>
        ) : null}
      </StateView>
    </Screen>
  );
}

function StartForm({ today }: { today: IsoDate }) {
  const { t } = useTranslation();
  const format = useFormatDate();
  const startPause = useAppStore((s) => s.startPause);
  const [start, setStart] = useState<IsoDate>(today);
  const [problems, setProblems] = useState<PauseProblem[]>([]);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    const result = await startPause(start, today);
    setBusy(false);
    setProblems(result.problems);
  }

  return (
    <>
      <Card tone="surfaceSoft">
        <Text>{t('pause.intro')}</Text>
      </Card>
      <Text variant="heading">{t('pause.startQuestion')}</Text>
      <MonthCalendar selected={start} onSelect={setStart} minDate={addDays(today, -730)} maxDate={today} />
      <Problems problems={problems} />
      <SaveErrorNotice />
      <Button label={t('pause.startButton', { date: format(start) })} onPress={save} loading={busy} />
    </>
  );
}

function EndForm({ pause, today }: { pause: SavedPause; today: IsoDate }) {
  const { t } = useTranslation();
  const format = useFormatDate();
  const endPause = useAppStore((s) => s.endPause);
  const [end, setEnd] = useState<IsoDate>(today);
  const [problems, setProblems] = useState<PauseProblem[]>([]);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    const result = await endPause(pause.id, end, today);
    setBusy(false);
    setProblems(result.problems);
  }

  return (
    <>
      <Card tone="surfaceSoft">
        <Text variant="heading">{t('pause.onSince', { date: format(pause.start) })}</Text>
        <Text>{t('pause.onBody')}</Text>
      </Card>
      <Text variant="heading">{t('pause.endQuestion')}</Text>
      <MonthCalendar selected={end} onSelect={setEnd} minDate={pause.start} maxDate={today} />
      <Problems problems={problems} />
      <SaveErrorNotice />
      <Button label={t('pause.endButton', { date: format(end) })} onPress={save} loading={busy} />
      <Text muted>{t('pause.afterEnd')}</Text>
    </>
  );
}

function PastPause({ pause }: { pause: SavedPause }) {
  const { t } = useTranslation();
  const format = useFormatDate();
  const deletePause = useAppStore((s) => s.deletePause);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    await deletePause(pause.id);
    setBusy(false);
  }

  return (
    <Card tone="surfaceSoft">
      <Text>{t('periods.range', { start: format(pause.start), end: format(pause.end ?? pause.start) })}</Text>
      {confirm ? (
        <View style={{ gap: spacing.sm }}>
          <Text>{t('pause.deleteWarning')}</Text>
          <Button label={t('pause.deleteConfirm')} onPress={remove} loading={busy} />
          <Button label={t('pause.deleteCancel')} variant="secondary" onPress={() => setConfirm(false)} />
        </View>
      ) : (
        <Button label={t('pause.delete')} variant="secondary" onPress={() => setConfirm(true)} />
      )}
    </Card>
  );
}

function Problems({ problems }: { problems: PauseProblem[] }) {
  const { t } = useTranslation();
  if (problems.length === 0) return null;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="assertive" style={{ gap: spacing.xs }}>
      {problems.map((p) => (
        <Text key={p} variant="heading">
          {t(`pause.problem.${p}`)}
        </Text>
      ))}
    </View>
  );
}
