import { buildReport } from '@/lib/rules/report';

import { reportHtml, reportSections } from '../reportSections';

const t = (key: string, o?: Record<string, unknown>) => (o ? `${key}${JSON.stringify(o)}` : key);
const format = (d: string) => d;

describe('reportSections and reportHtml', () => {
  const report = buildReport({
    periods: [{ start: '2026-12-01', end: '2026-12-05' }],
    pauses: [],
    logs: [{ date: '2026-12-02', bleeding: 'heavy', pain: null, symptoms: [], mood: null, medicine: '', notes: '<b>hi</b>' }],
    months: 3,
    extras: { notes: true, medicine: false, mood: false },
    today: '2026-12-20',
  });

  it('has periods, cycles, daily log, and her ticked notes', () => {
    const sections = reportSections(report, t, format);
    expect(sections.map((s) => s.title)).toEqual(['report.periods', 'report.cycles', 'report.daily', 'report.extras']);
  });

  it('shows her words as text, never as markup', () => {
    const html = reportHtml({ title: 'T', range: 'R', footer: 'F', sections: reportSections(report, t, format), lang: 'ar', dir: 'rtl' });
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('&lt;b&gt;hi&lt;/b&gt;');
    expect(html).not.toContain('<b>hi</b>');
  });
});
