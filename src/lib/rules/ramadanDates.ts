import type { IsoDate } from './dates';

// Ramadan dates by the Umm al-Qura calendar, as announced in Saudi Arabia.
// start = 1 Ramadan, end = the last day of Ramadan (the day before Eid al-Fitr).
// She can move each date by one day to match her country (limits.ramadanShiftMax).
// New years come with app updates. Checked 2026-12-20:
// - 1445: Saudi Supreme Court, start 11 Mar 2024, 30 days, Eid 10 Apr (saudigazette.com.sa/article/641095, gulfbusiness.com Ramadan 2024 dates)
// - 1446: start 1 Mar 2025, Eid 30 Mar (saudigazette.com.sa/article/650534)
// - 1447: start 18 Feb 2026, 30 days, Eid 20 Mar (Royal Court statements, okaz.com.sa)
// - 1448: Umm al-Qura forecast, start 8 Feb 2027, 29 days, Eid 9 Mar (makkahlive.net). Not yet announced.
export type RamadanDates = { hijriYear: number; start: IsoDate; end: IsoDate };

export const ramadanDates: readonly RamadanDates[] = [
  { hijriYear: 1445, start: '2024-03-11', end: '2024-04-09' },
  { hijriYear: 1446, start: '2025-03-01', end: '2025-03-29' },
  { hijriYear: 1447, start: '2026-02-18', end: '2026-03-19' },
  { hijriYear: 1448, start: '2027-02-08', end: '2027-03-08' },
];
