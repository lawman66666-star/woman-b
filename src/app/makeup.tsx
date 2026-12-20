import { useState } from 'react';
import { View } from 'react-native';

import { goBack } from '@/components/goBack';
import { SaveErrorNotice } from '@/components/SaveErrorNotice';
import { Button, Card, ChipGroup, MonthCalendar, Screen, StateView, Stepper, Text } from '@/components/ui';
import { useFormatDate, useTranslation } from '@/lib/i18n';
import { addDays, localToday, type IsoDate } from '@/lib/rules/dates';
import { makeupOlderYears, ramadanMaxDays } from '@/lib/rules/limits';
import {
  endAnswers,
  makeupSummary,
  startAnswers,
  totals,
  type MakeupProblem,
  type Question,
  type RamadanYear,
  type YearProblem,
  type YearSummary,
} from '@/lib/rules/makeup';
import { ramadanDates } from '@/lib/rules/ramadanDates';
import { useAppStore } from '@/lib/store';
import { spacing } from '@/lib/theme';

// Ramadan make-up days counter. The app counts only: it gives no religious rulings.
export default function MakeupScreen() {
  const { t } = useTranslation();
  const [today] = useState(localToday);
  const status = useAppStore((s) => s.status);
  const periods = useAppStore((s) => s.periods);
  const years = useAppStore((s) => s.ramadanYears);
  const makeupDays = useAppStore((s) => s.makeupDays);
  const summary = makeupSummary({ calendar: ramadanDates, years, makeupDays, periods, today });
  const all = totals(summary);
  const latestYear = summary.filter((s) => s.dates).at(-1)?.year.hijriYear ?? ramadanDates[ramadanDates.length - 1].hijriYear;

  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => goBack()} />
      <Text variant="title">{t('makeup.title')}</Text>
      <StateView status={status}>
        <Card tone="success">
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm }}>
            <Total label={t('makeup.owed')} value={all.owed} />
            <Total label={t('makeup.done')} value={all.done} />
            <Total label={t('makeup.left')} value={all.left} />
          </View>
        </Card>

        <MadeUpForm today={today} nothingLeft={all.left === 0} />
        <SaveErrorNotice />

        {summary.map((s) => (
          <YearCard key={s.year.hijriYear} summary={s} />
        ))}

        <OlderYearForm latestYear={latestYear} />

        <Card tone="surfaceSoft">
          <Text>{t('makeup.countOnly')}</Text>
          <Text>{t('makeup.fidya')}</Text>
        </Card>
      </StateView>
    </Screen>
  );
}

function Total({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text variant="title" center>
        {String(value)}
      </Text>
      <Text center>{label}</Text>
    </View>
  );
}

// "I made up a day", with undo for the latest days.
function MadeUpForm({ today, nothingLeft }: { today: IsoDate; nothingLeft: boolean }) {
  const { t } = useTranslation();
  const format = useFormatDate();
  const makeupDays = useAppStore((s) => s.makeupDays);
  const addMakeupDay = useAppStore((s) => s.addMakeupDay);
  const undoMakeupDay = useAppStore((s) => s.undoMakeupDay);
  const [date, setDate] = useState<IsoDate>(today);
  const [pickDay, setPickDay] = useState(false);
  const [problems, setProblems] = useState<MakeupProblem[]>([]);
  const [busy, setBusy] = useState(false);

  async function add() {
    setBusy(true);
    const result = await addMakeupDay(date, today);
    setBusy(false);
    setProblems(result.problems);
  }

  return (
    <>
      {nothingLeft ? <Text>{t('makeup.nothingLeftNote')}</Text> : null}
      <Button label={t('makeup.madeUp', { date: format(date) })} onPress={add} loading={busy} disabled={nothingLeft} />
      {pickDay ? (
        <MonthCalendar selected={date} onSelect={setDate} minDate={addDays(today, -730)} maxDate={today} />
      ) : (
        <Button label={t('makeup.otherDay')} variant="secondary" onPress={() => setPickDay(true)} />
      )}
      <Problems problems={problems} />
      {makeupDays.length > 0 ? (
        <Card tone="surfaceSoft">
          <Text variant="heading">{t('makeup.recent')}</Text>
          {makeupDays.slice(0, 5).map((d) => (
            <View key={d.id} style={{ gap: spacing.xs }}>
              <Text>{t('makeup.recentDay', { date: format(d.date), year: d.hijriYear })}</Text>
              <Button label={t('makeup.undo')} variant="secondary" onPress={() => undoMakeupDay(d.id)} />
            </View>
          ))}
        </Card>
      ) : null}
    </>
  );
}

function YearCard({ summary: s }: { summary: YearSummary }) {
  const { t } = useTranslation();
  const format = useFormatDate();
  const saveRamadanYear = useAppStore((st) => st.saveRamadanYear);
  const y = s.year;
  // Until she changes a number herself, the fields follow what is saved and what her log suggests.
  const [editedNumber, setMyNumber] = useState<number | null>(null);
  const [editedManual, setManual] = useState<number | null>(null);
  const myNumber = editedNumber ?? y.confirmedDays ?? s.suggestion.days;
  const manual = editedManual ?? y.manualDays;
  const [problems, setProblems] = useState<YearProblem[]>([]);
  const [showMore, setShowMore] = useState(false);

  async function save(change: (y: RamadanYear) => RamadanYear) {
    const result = await saveRamadanYear(y.hijriYear, change);
    setProblems(result.problems);
    if (result.saved) {
      setMyNumber(null);
      setManual(null);
    }
  }

  const shiftOptions = [
    { value: '-1', label: t('makeup.shift.earlier') },
    { value: '0', label: t('makeup.shift.same') },
    { value: '1', label: t('makeup.shift.later') },
  ] as const;

  return (
    <Card tone="surface">
      <Text variant="heading">{t('makeup.yearTitle', { year: y.hijriYear })}</Text>
      {s.range ? (
        <Text muted>{t('periods.range', { start: format(s.range.start), end: format(s.range.end) })}</Text>
      ) : (
        <Text muted>{t('makeup.addedByHand')}</Text>
      )}
      <Text variant="heading">
        {t('makeup.yearLine', { owed: s.owed, done: s.done, left: s.left })}
      </Text>

      {s.suggestion.questions.map((q) => (
        <AnswerQuestion key={`${q.periodStart}-${q.kind}`} question={q} year={y} save={save} />
      ))}

      {s.suggestion.longBleeding ? (
        <Text variant="heading" accessibilityRole="alert">
          {t('makeup.longBleeding')}
        </Text>
      ) : null}

      {s.range ? (
        <>
          <Text>{t('makeup.suggested', { value: t('periods.days', { count: s.suggestion.days }) })}</Text>
          {y.confirmedDays !== null ? <Text>{t('makeup.yourNumber', { value: t('periods.days', { count: y.confirmedDays }) })}</Text> : null}
          {s.suggestionChanged ? <Text variant="heading">{t('makeup.suggestionChanged')}</Text> : null}
          <Stepper
            label={t('makeup.myNumber')}
            value={myNumber}
            min={0}
            max={ramadanMaxDays}
            onChange={setMyNumber}
            unit={t('makeup.daysUnit')}
            decreaseLabel={t('makeup.less')}
            increaseLabel={t('makeup.more')}
          />
          <Button
            label={t('makeup.confirm', { value: t('periods.days', { count: myNumber }) })}
            onPress={() => save((c) => ({ ...c, confirmedDays: myNumber, suggestedAtConfirm: s.suggestion.days }))}
          />
          {y.confirmedDays !== null ? (
            <Button
              label={t('makeup.useSuggestion', { value: t('periods.days', { count: s.suggestion.days }) })}
              variant="secondary"
              onPress={() => save((c) => ({ ...c, confirmedDays: null, suggestedAtConfirm: null }))}
            />
          ) : null}
        </>
      ) : null}

      {showMore || !s.range ? (
        <>
          <Text variant="heading">{t('makeup.manualTitle')}</Text>
          <Text muted>{s.range ? t('makeup.manualHint') : t('makeup.olderHint')}</Text>
          <Stepper
            label={t('makeup.manualTitle')}
            value={manual}
            min={0}
            max={ramadanMaxDays}
            onChange={setManual}
            unit={t('makeup.daysUnit')}
            decreaseLabel={t('makeup.less')}
            increaseLabel={t('makeup.more')}
          />
          <Button
            label={t('makeup.saveManual', { value: t('periods.days', { count: manual }) })}
            variant="secondary"
            onPress={() => save((c) => ({ ...c, manualDays: manual }))}
          />
          {s.range ? (
            <>
              <Text variant="heading">{t('makeup.shiftTitle')}</Text>
              <Text>{t('makeup.shiftStart')}</Text>
              <ChipGroup
                accessibilityLabel={t('makeup.shiftStart')}
                options={shiftOptions}
                selected={[String(y.startShift) as '-1' | '0' | '1']}
                onToggle={(v) => save((c) => ({ ...c, startShift: Number(v) }))}
              />
              <Text>{t('makeup.shiftEnd')}</Text>
              <ChipGroup
                accessibilityLabel={t('makeup.shiftEnd')}
                options={shiftOptions}
                selected={[String(y.endShift) as '-1' | '0' | '1']}
                onToggle={(v) => save((c) => ({ ...c, endShift: Number(v) }))}
              />
            </>
          ) : null}
        </>
      ) : (
        <Button label={t('makeup.moreOptions')} variant="secondary" onPress={() => setShowMore(true)} />
      )}
      <Problems problems={problems} />
    </Card>
  );
}

function AnswerQuestion({
  question: q,
  year,
  save,
}: {
  question: Question;
  year: RamadanYear;
  save: (change: (y: RamadanYear) => RamadanYear) => Promise<void>;
}) {
  const { t } = useTranslation();
  const format = useFormatDate();
  const label = t(q.kind === 'start' ? 'makeup.askStart' : 'makeup.askEnd', { date: format(q.date) });
  const options = (q.kind === 'start' ? startAnswers : endAnswers).map((v) => ({ value: v, label: t(`makeup.answer.${v}`) }));

  function choose(v: string) {
    const current = year.answers[q.periodStart] ?? {};
    // Tapping the chosen answer again clears it.
    const next = { ...current, [q.kind]: v === q.answer ? undefined : v };
    save((c) => ({ ...c, answers: { ...c.answers, [q.periodStart]: next } }));
  }

  return (
    <View style={{ gap: spacing.xs }}>
      <Text>{label}</Text>
      <ChipGroup accessibilityLabel={label} options={options} selected={q.answer ? [q.answer] : []} onToggle={choose} />
      {q.answer === null ? <Text muted>{t(q.kind === 'start' ? 'makeup.noAnswerStart' : 'makeup.noAnswerEnd')}</Text> : null}
    </View>
  );
}

// Days from a year before the app: she types her best estimate.
function OlderYearForm({ latestYear }: { latestYear: number }) {
  const { t } = useTranslation();
  const saveRamadanYear = useAppStore((s) => s.saveRamadanYear);
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(latestYear - 1);
  const [days, setDays] = useState(1);
  const [problems, setProblems] = useState<YearProblem[]>([]);
  const [saved, setSaved] = useState(false);

  async function save() {
    const result = await saveRamadanYear(year, (c) => ({ ...c, manualDays: days }));
    setProblems(result.problems);
    setSaved(result.saved);
  }

  if (!open) return <Button label={t('makeup.addOlder')} variant="secondary" onPress={() => setOpen(true)} />;
  return (
    <Card tone="surfaceSoft">
      <Text variant="heading">{t('makeup.addOlder')}</Text>
      <Text>{t('makeup.olderHint')}</Text>
      <Stepper
        label={t('makeup.olderYear')}
        value={year}
        min={latestYear - makeupOlderYears}
        max={latestYear - 1}
        onChange={setYear}
        unit={t('makeup.hijriUnit')}
        decreaseLabel={t('makeup.less')}
        increaseLabel={t('makeup.more')}
      />
      <Stepper
        label={t('makeup.manualTitle')}
        value={days}
        min={1}
        max={ramadanMaxDays}
        onChange={setDays}
        unit={t('makeup.daysUnit')}
        decreaseLabel={t('makeup.less')}
        increaseLabel={t('makeup.more')}
      />
      <Button label={t('makeup.saveOlder', { value: t('periods.days', { count: days }), year })} onPress={save} />
      {saved ? <Text accessibilityLiveRegion="polite">{t('periods.saved')}</Text> : null}
      <Problems problems={problems} />
    </Card>
  );
}

function Problems({ problems }: { problems: (MakeupProblem | YearProblem)[] }) {
  const { t } = useTranslation();
  if (problems.length === 0) return null;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="assertive" style={{ gap: spacing.xs }}>
      {problems.map((p) => (
        <Text key={p} variant="heading">
          {t(`makeup.problem.${p}`)}
        </Text>
      ))}
    </View>
  );
}
