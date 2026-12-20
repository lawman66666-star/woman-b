import { useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { goBack } from '@/components/goBack';
import { SaveErrorNotice } from '@/components/SaveErrorNotice';
import { Button, Card, ChipGroup, Screen, StateView, Text, TextField } from '@/components/ui';
import { useFormatDate, useTranslation } from '@/lib/i18n';
import {
  bleedingLevels,
  emptyLog,
  isEmptyLog,
  moods,
  painLevels,
  symptomList,
  type DailyLog,
  type DailyLogProblem,
} from '@/lib/rules/dailyLog';
import { isIsoDate, localToday } from '@/lib/rules/dates';
import { medicineMaxLength, notesMaxLength } from '@/lib/rules/limits';
import { useAppStore } from '@/lib/store';
import { spacing } from '@/lib/theme';

// One day's log: bleeding, pain, symptoms, mood, medicine and notes.
export default function DailyLogScreen() {
  const { t } = useTranslation();
  const format = useFormatDate();
  const params = useLocalSearchParams<{ date: string }>();
  const [today] = useState(localToday);
  const date = params.date === 'today' ? today : params.date;
  const status = useAppStore((s) => s.status);
  const saved = useAppStore((s) => s.dailyLogs.find((l) => l.date === date) ?? null);
  const valid = isIsoDate(date) && date <= today;

  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => goBack()} />
      <Text variant="title">{t('log.title')}</Text>
      <StateView status={status} isEmpty={!valid} emptyText={t('log.badDate')}>
        {valid ? (
          <>
            <Text variant="heading">{date === today ? t('log.today', { date: format(date) }) : format(date)}</Text>
            {/* key: a fresh form when the saved day changes from outside */}
            <LogForm key={date} initial={saved ?? emptyLog(date)} hasSaved={saved !== null} today={today} />
          </>
        ) : null}
      </StateView>
    </Screen>
  );
}

function LogForm({ initial, hasSaved, today }: { initial: DailyLog; hasSaved: boolean; today: string }) {
  const { t } = useTranslation();
  const saveDailyLog = useAppStore((s) => s.saveDailyLog);
  const clearDailyLog = useAppStore((s) => s.clearDailyLog);
  const [log, setLog] = useState(initial);
  const [problems, setProblems] = useState<DailyLogProblem[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const set = (change: Partial<DailyLog>) => setLog((l) => ({ ...l, ...change }));
  // One choice: tapping the chosen one again un-chooses it.
  const pick = <T,>(current: T | null, value: T) => (current === value ? null : value);

  async function save() {
    setBusy(true);
    const result = await saveDailyLog(log, today);
    setBusy(false);
    setProblems(result.problems);
    if (result.saved) goBack();
  }

  async function clear() {
    setBusy(true);
    const ok = await clearDailyLog(log.date);
    setBusy(false);
    if (ok) goBack();
  }

  return (
    <View style={{ gap: spacing.md }}>
      <Section title={t('log.bleeding')}>
        <ChipGroup
          accessibilityLabel={t('log.bleeding')}
          tone="surface"
          options={bleedingLevels.map((v) => ({ value: v, label: t(`log.bleedingLevel.${v}`) }))}
          selected={log.bleeding ? [log.bleeding] : []}
          onToggle={(v) => set({ bleeding: pick(log.bleeding, v) })}
        />
      </Section>

      <Section title={t('log.pain')}>
        <ChipGroup
          accessibilityLabel={t('log.pain')}
          options={painLevels.map((v) => ({ value: v, label: t(`log.painLevel.${v}`) }))}
          selected={log.pain ? [log.pain] : []}
          onToggle={(v) => set({ pain: pick(log.pain, v) })}
        />
      </Section>

      <Section title={t('log.symptoms')} hint={t('log.symptomsHint')}>
        <ChipGroup
          multiple
          accessibilityLabel={t('log.symptoms')}
          options={symptomList.map((v) => ({ value: v, label: t(`log.symptom.${v}`) }))}
          selected={log.symptoms}
          onToggle={(v) =>
            set({ symptoms: log.symptoms.includes(v) ? log.symptoms.filter((s) => s !== v) : [...log.symptoms, v] })
          }
        />
      </Section>

      <Section title={t('log.mood')}>
        <ChipGroup
          accessibilityLabel={t('log.mood')}
          tone="surfaceSoft"
          options={moods.map((v) => ({ value: v, label: t(`log.moodChoice.${v}`) }))}
          selected={log.mood ? [log.mood] : []}
          onToggle={(v) => set({ mood: pick(log.mood, v) })}
        />
      </Section>

      <TextField
        label={t('log.medicine')}
        placeholder={t('log.medicineHint')}
        value={log.medicine}
        onChange={(medicine) => set({ medicine })}
        maxLength={medicineMaxLength}
      />
      <TextField
        label={t('log.notes')}
        value={log.notes}
        onChange={(notes) => set({ notes })}
        maxLength={notesMaxLength}
        multiline
      />

      {problems.length > 0 ? (
        <View accessibilityRole="alert" accessibilityLiveRegion="assertive">
          {problems.map((p) => (
            <Text key={p} variant="heading">
              {t(`log.problem.${p}`)}
            </Text>
          ))}
        </View>
      ) : null}
      <SaveErrorNotice />

      <Button
        label={isEmptyLog(log) && hasSaved ? t('log.saveEmpty') : t('log.save')}
        onPress={save}
        loading={busy && !confirmClear}
        disabled={busy || (isEmptyLog(log) && !hasSaved)}
      />

      {hasSaved ? (
        confirmClear ? (
          <Card tone="accent">
            <Text variant="heading">{t('log.clearTitle')}</Text>
            <Text>{t('log.clearBody')}</Text>
            <Button label={t('log.clearConfirm')} onPress={clear} loading={busy} />
            <Button label={t('log.clearCancel')} variant="secondary" onPress={() => setConfirmClear(false)} />
          </Card>
        ) : (
          <Button label={t('log.clear')} variant="secondary" onPress={() => setConfirmClear(true)} />
        )
      ) : null}
    </View>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="heading">{title}</Text>
      {hint ? <Text muted>{hint}</Text> : null}
      {children}
    </View>
  );
}
