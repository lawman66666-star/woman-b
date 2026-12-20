import { addDays, type IsoDate } from './dates';
import {
  reminderLateDaysAfter,
  reminderMakeupDaysBefore,
  reminderPlanDays,
  reminderSoonDaysBefore,
  remindersPerDay,
} from './limits';
import type { Forecast } from './prediction';
import type { RamadanDates } from './ramadanDates';

// In order of importance: when a day has more than 2, the first ones win.
export const reminderKinds = ['periodLate', 'periodSoon', 'makeupLeft', 'dailyLog', 'backup'] as const;
export type ReminderKind = (typeof reminderKinds)[number];

// hour is null for the daily reminder until she picks a time.
export type ReminderSetting = { kind: ReminderKind; enabled: boolean; hour: number | null; minute: number };
export type PlannedReminder = { kind: ReminderKind; date: IsoDate; hour: number; minute: number };

export type ReminderInput = {
  settings: readonly ReminderSetting[];
  forecast: Forecast;
  makeupLeft: number;
  ramadan: readonly RamadanDates[];
  today: IsoDate;
  nowMinutes: number; // minutes since midnight, so a time already passed today is skipped
  backupDue?: IsoDate | null; // from backupDueDate; a missed day moves to the next possible time
};

export function planReminders({ settings, forecast, makeupLeft, ramadan, today, nowMinutes, backupDue = null }: ReminderInput): PlannedReminder[] {
  const planned: PlannedReminder[] = [];
  const last = addDays(today, reminderPlanDays - 1);
  const add = (s: ReminderSetting, date: IsoDate) => {
    if (s.hour === null || date < today || date > last) return;
    if (date === today && s.hour * 60 + s.minute <= nowMinutes) return;
    planned.push({ kind: s.kind, date, hour: s.hour, minute: s.minute });
  };

  for (const s of settings) {
    if (!s.enabled) continue;
    if (s.kind === 'periodSoon' && forecast.kind === 'ready' && forecast.prediction.status === 'before') {
      add(s, addDays(forecast.prediction.rangeStart, -reminderSoonDaysBefore));
    }
    if (s.kind === 'periodLate' && forecast.kind === 'ready') {
      add(s, addDays(forecast.prediction.rangeEnd, reminderLateDaysAfter));
    }
    if (s.kind === 'makeupLeft' && makeupLeft > 0) {
      const next = ramadan.find((r) => r.start > today);
      if (next) add(s, addDays(next.start, -reminderMakeupDaysBefore));
    }
    if (s.kind === 'backup' && backupDue !== null && s.hour !== null) {
      let date = backupDue < today ? today : backupDue;
      if (date === today && s.hour * 60 + s.minute <= nowMinutes) date = addDays(today, 1);
      add(s, date);
    }
    if (s.kind === 'dailyLog') {
      for (let i = 0; i < reminderPlanDays; i++) add(s, addDays(today, i));
    }
  }

  // At most 2 a day, the most important first.
  const rank = (k: ReminderKind) => reminderKinds.indexOf(k);
  planned.sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : rank(a.kind) - rank(b.kind)));
  const perDay = new Map<IsoDate, number>();
  return planned.filter((p) => {
    const n = perDay.get(p.date) ?? 0;
    perDay.set(p.date, n + 1);
    return n < remindersPerDay;
  });
}

export type ReminderProblem = 'timeInvalid' | 'timeNeeded';

export function checkReminderSetting(s: ReminderSetting): ReminderProblem | null {
  if (s.hour !== null && (!Number.isInteger(s.hour) || s.hour < 0 || s.hour > 23)) return 'timeInvalid';
  if (!Number.isInteger(s.minute) || s.minute < 0 || s.minute > 59) return 'timeInvalid';
  if (s.enabled && s.hour === null) return 'timeNeeded';
  return null;
}
