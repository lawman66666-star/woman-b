// The only sources the helper may cite. Each link was checked on 2026-12-20.
// Free instead of a paid live web search (owner's choice, M19): the question goes to no search engine.
export type TrustedSource = { id: string; topic: string; ar: string; en: string; url: string };

export const trustedSources: TrustedSource[] = [
  { id: 'who-rights', topic: 'menstrual health in general', ar: 'منظمة الصحة العالمية: الصحة في أثناء الدورة', en: 'WHO: menstrual health and rights', url: 'https://www.who.int/news/item/22-06-2022-who-statement-on-menstrual-health-and-rights' },
  { id: 'nhs-periods', topic: 'periods, normal cycle length and bleeding', ar: 'هيئة الصحة البريطانية: الدورة الشهرية', en: 'NHS: periods', url: 'https://www.nhs.uk/conditions/periods/' },
  { id: 'nhs-starting', topic: 'first periods, teenagers', ar: 'هيئة الصحة البريطانية: بداية الدورة', en: 'NHS: starting periods', url: 'https://www.nhs.uk/conditions/periods/starting-periods/' },
  { id: 'nhs-heavy', topic: 'heavy bleeding', ar: 'هيئة الصحة البريطانية: الدورة الغزيرة', en: 'NHS: heavy periods', url: 'https://www.nhs.uk/conditions/heavy-periods/' },
  { id: 'nhs-pain', topic: 'period pain and cramps', ar: 'هيئة الصحة البريطانية: ألم الدورة', en: 'NHS: period pain', url: 'https://www.nhs.uk/conditions/period-pain/' },
  { id: 'nhs-pms', topic: 'PMS, mood and symptoms before a period', ar: 'هيئة الصحة البريطانية: متلازمة ما قبل الدورة', en: 'NHS: PMS', url: 'https://www.nhs.uk/conditions/pre-menstrual-syndrome/' },
  { id: 'nhs-irregular', topic: 'irregular periods', ar: 'هيئة الصحة البريطانية: عدم انتظام الدورة', en: 'NHS: irregular periods', url: 'https://www.nhs.uk/conditions/irregular-periods/' },
  { id: 'nhs-missed', topic: 'late, stopped or missed periods', ar: 'هيئة الصحة البريطانية: تأخر الدورة أو انقطاعها', en: 'NHS: stopped or missed periods', url: 'https://www.nhs.uk/conditions/stopped-or-missed-periods/' },
  { id: 'nhs-endo', topic: 'endometriosis', ar: 'هيئة الصحة البريطانية: بطانة الرحم المهاجرة', en: 'NHS: endometriosis', url: 'https://www.nhs.uk/conditions/endometriosis/' },
  { id: 'nhs-pcos', topic: 'polycystic ovary syndrome', ar: 'هيئة الصحة البريطانية: تكيّس المبايض', en: 'NHS: polycystic ovary syndrome', url: 'https://www.nhs.uk/conditions/polycystic-ovary-syndrome-pcos/' },
  { id: 'binbaz-makeup', topic: 'Islamic ruling: making up missed Ramadan fasts after a period', ar: 'موقع الشيخ ابن باز: قضاء الصيام', en: 'Bin Baz website: making up fasts', url: 'https://binbaz.org.sa/fatwas/9039' },
  { id: 'iftaa-makeup', topic: 'Islamic ruling: late make-up fasts', ar: 'دار الإفتاء المصرية: تأخير القضاء', en: 'Dar al-Ifta (Egypt): late make-up fasts', url: 'https://dar-alifta.org/ar/fatwa/details/18377/' },
];
