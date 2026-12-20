import type { IsoDate } from '@/lib/rules/dates';
import type { Report } from '@/lib/rules/report';

// The report as titled sections of plain lines. The preview screen and the PDF both use it,
// so she sees exactly what the file will hold.
export type ReportSection = { title: string; lines: string[] };
type T = (key: string, options?: Record<string, unknown>) => string;

export function reportSections(r: Report, t: T, format: (d: IsoDate) => string): ReportSection[] {
  const days = (n: number) => t('periods.days', { count: n });
  const sections: ReportSection[] = [];

  sections.push({
    title: t('report.periods'),
    lines:
      r.periods.length === 0
        ? [t('report.none')]
        : r.periods.map((p) =>
            p.end
              ? t('report.periodLine', { start: format(p.start), end: format(p.end), days: days(p.length) })
              : t('report.periodOngoing', { start: format(p.start), days: days(p.length) }),
          ),
  });

  sections.push({
    title: t('report.cycles'),
    lines: [
      ...(r.cycles.length === 0
        ? [t('report.none')]
        : r.cycles.map((c) => t('report.cycleLine', { start: format(c.start), days: days(c.length) }))),
      ...(r.averageCycle !== null ? [t('report.averageCycle', { days: days(r.averageCycle) })] : []),
      ...(r.averagePeriod !== null ? [t('report.averagePeriod', { days: days(r.averagePeriod) })] : []),
    ],
  });

  const daily = [
    r.loggedDays === 0 ? t('report.noLogs') : t('report.loggedDays', { days: days(r.loggedDays) }),
    ...r.bleeding.map((b) => t('report.countLine', { label: `${t('log.bleeding')}: ${t(`log.bleedingLevel.${b.level}`)}`, days: days(b.days) })),
    ...r.pain.map((p) => t('report.countLine', { label: `${t('log.pain')}: ${t(`log.painLevel.${p.level}`)}`, days: days(p.days) })),
    ...r.symptoms.map((s) => t('report.countLine', { label: t(`log.symptom.${s.symptom}`), days: days(s.days) })),
  ];
  sections.push({ title: t('report.daily'), lines: daily });

  if (r.extraDays.length > 0) {
    sections.push({
      title: t('report.extras'),
      lines: r.extraDays.map((d) =>
        [
          format(d.date),
          d.mood ? `${t('log.mood')}: ${t(`log.moodChoice.${d.mood}`)}` : null,
          d.medicine ? `${t('log.medicine')}: ${d.medicine}` : null,
          d.notes ? `${t('log.notes')}: ${d.notes}` : null,
        ]
          .filter(Boolean)
          .join(' · '),
      ),
    });
  }
  return sections;
}

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// A plain, printable page. Her own words are escaped so they show as text only.
export function reportHtml(opts: { title: string; range: string; footer: string; sections: ReportSection[]; lang: string; dir: 'rtl' | 'ltr' }): string {
  const body = opts.sections
    .map((s) => `<h2>${escape(s.title)}</h2><ul>${s.lines.map((l) => `<li>${escape(l)}</li>`).join('')}</ul>`)
    .join('');
  return `<!DOCTYPE html><html lang="${opts.lang}" dir="${opts.dir}"><head><meta charset="utf-8">
<style>
@page { margin: 18mm; }
body { font-family: -apple-system, 'Segoe UI', Tahoma, Arial, sans-serif; color: #4A2B45; font-size: 12pt; line-height: 1.6; }
h1 { font-size: 18pt; margin: 0 0 4pt; }
h2 { font-size: 13pt; margin: 14pt 0 4pt; padding-bottom: 2pt; border-bottom: 1px solid #E6DDF5; }
ul { margin: 0; padding-inline-start: 18pt; }
.range { margin: 0 0 8pt; }
.footer { margin-top: 18pt; font-size: 9pt; }
</style></head><body>
<h1>${escape(opts.title)}</h1><p class="range">${escape(opts.range)}</p>${body}<p class="footer">${escape(opts.footer)}</p>
</body></html>`;
}
