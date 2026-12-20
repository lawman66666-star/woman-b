import { useState } from 'react';

import { goBack } from '@/components/goBack';
import { Button, Card, Checkbox, ChipGroup, Screen, StateView, Text } from '@/components/ui';
import { useFormatDate, useLanguage, useTranslation } from '@/lib/i18n';
import { localToday } from '@/lib/rules/dates';
import { reportMonths } from '@/lib/rules/limits';
import { buildReport, type ReportExtras, type ReportMonths } from '@/lib/rules/report';
import { makeAndShareReport, reportFileSupported } from '@/lib/services/report';
import { reportHtml, reportSections } from '@/lib/services/reportSections';
import { useAppStore } from '@/lib/store';

// Doctor report: pick a period of time, see a preview, then make a PDF and share it.
export default function ReportScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const format = useFormatDate();
  const [today] = useState(localToday);
  const status = useAppStore((s) => s.status);
  const periods = useAppStore((s) => s.periods);
  const pauses = useAppStore((s) => s.pauses);
  const logs = useAppStore((s) => s.dailyLogs);
  const [months, setMonths] = useState<ReportMonths>(3);
  const [extras, setExtras] = useState<ReportExtras>({ notes: false, medicine: false, mood: false });
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<'done' | 'failed' | null>(null);

  const report = buildReport({ periods, pauses, logs, months, extras, today });
  const sections = reportSections(report, (key, options) => t(key, { ...options }), format);
  const range = t('report.range', { from: format(report.from), to: format(report.to) });

  async function share() {
    setBusy(true);
    setResult(null);
    try {
      const html = reportHtml({
        title: t('report.fileTitle'),
        range,
        footer: t('report.footer'),
        sections,
        lang: language,
        dir: language === 'ar' ? 'rtl' : 'ltr',
      });
      await makeAndShareReport(html, t('report.title'));
      setResult('done');
    } catch {
      // Nothing from the report is logged.
      setResult('failed');
    } finally {
      setBusy(false);
      setAsking(false);
    }
  }

  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => goBack()} />
      <Text variant="title">{t('report.title')}</Text>
      <StateView status={status}>
        <Text muted>{t('report.intro')}</Text>
        <Text variant="heading">{t('report.months')}</Text>
        <ChipGroup
          accessibilityLabel={t('report.months')}
          options={reportMonths.map((m) => ({ value: String(m), label: t('report.monthsChoice', { count: m }) }))}
          selected={[String(months)]}
          onToggle={(v) => setMonths(Number(v) as ReportMonths)}
        />

        <Text variant="heading">{t('report.addTitle')}</Text>
        <Text muted>{t('report.addHint')}</Text>
        {(['notes', 'medicine', 'mood'] as const).map((k) => (
          <Checkbox key={k} label={t(`report.add.${k}`)} checked={extras[k]} onChange={(v) => setExtras({ ...extras, [k]: v })} />
        ))}

        <Text variant="heading">{t('report.preview')}</Text>
        <Card tone="surfaceSoft">
          <Text variant="heading">{t('report.fileTitle')}</Text>
          <Text muted>{range}</Text>
          {sections.map((s) => (
            <Card key={s.title} tone="surface">
              <Text variant="heading">{s.title}</Text>
              {s.lines.map((line, i) => (
                <Text key={i}>{line}</Text>
              ))}
            </Card>
          ))}
          <Text muted>{t('report.footer')}</Text>
        </Card>

        {!reportFileSupported ? (
          <Text muted>{t('report.phoneOnly')}</Text>
        ) : asking ? (
          <Card tone="accent">
            <Text variant="heading">{t('report.warnTitle')}</Text>
            <Text>{t('report.warnBody')}</Text>
            <Button label={t('report.warnOk')} loading={busy} onPress={share} />
            <Button label={t('report.cancel')} variant="secondary" onPress={() => setAsking(false)} />
          </Card>
        ) : (
          <Button label={t('report.make')} onPress={() => setAsking(true)} />
        )}
        {result ? <Text accessibilityLiveRegion="polite">{t(`report.${result}`)}</Text> : null}
      </StateView>
    </Screen>
  );
}
