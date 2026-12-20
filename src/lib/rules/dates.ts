// Day dates are plain "YYYY-MM-DD" text with no time zone (see PLAN.md).
// These helpers never use the time of day, so they work the same in every country.

export type IsoDate = string;

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

export function toIsoDate(year: number, month: number, day: number): IsoDate {
  // month is 1-12
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseIsoDate(value: string): { year: number; month: number; day: number } | null {
  const m = ISO.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function isIsoDate(value: unknown): value is IsoDate {
  return typeof value === 'string' && parseIsoDate(value) !== null;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function toUtcDay(value: IsoDate): number {
  const p = parseIsoDate(value);
  if (!p) throw new Error(`Not a date: ${value}`);
  return Date.UTC(p.year, p.month - 1, p.day) / 86_400_000;
}

export function daysBetween(from: IsoDate, to: IsoDate): number {
  return toUtcDay(to) - toUtcDay(from);
}

export function addDays(value: IsoDate, days: number): IsoDate {
  const d = new Date((toUtcDay(value) + days) * 86_400_000);
  return toIsoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

// Today on her phone's own calendar.
export function localToday(now: Date = new Date()): IsoDate {
  return toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

// 0 = Sunday ... 6 = Saturday
export function weekdayOf(value: IsoDate): number {
  return new Date(toUtcDay(value) * 86_400_000).getUTCDay();
}

// Weeks of a month for a calendar grid. Empty cells are null. Weeks start on Sunday.
export function monthGrid(year: number, month: number): (IsoDate | null)[][] {
  const first = weekdayOf(toIsoDate(year, month, 1));
  const cells: (IsoDate | null)[] = Array.from({ length: first }, () => null);
  for (let day = 1; day <= daysInMonth(year, month); day++) cells.push(toIsoDate(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (IsoDate | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function shiftMonth(year: number, month: number, by: number): { year: number; month: number } {
  const index = year * 12 + (month - 1) + by;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}
