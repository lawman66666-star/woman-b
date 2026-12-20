import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useTranslation } from '@/lib/i18n';
import { localToday, parseIsoDate } from '@/lib/rules/dates';
import { makeupSummary, totals } from '@/lib/rules/makeup';
import { forecast } from '@/lib/rules/prediction';
import { ramadanDates } from '@/lib/rules/ramadanDates';
import { backupDueDate } from '@/lib/rules/backupFile';
import { planReminders } from '@/lib/rules/reminders';
import { reminderPermission, remindersSupported, replaceReminders } from '@/lib/services/notifications';
import { useAppStore } from '@/lib/store';

// Plans the reminders again after every change, and each time the app comes back to the front.
// Nothing is scheduled until she has read the locked-screen notice and allowed notifications.
export function ReminderSync() {
  const { t } = useTranslation();
  const [tick, setTick] = useState(0);
  const status = useAppStore((s) => s.status);
  const noticeSeen = useAppStore((s) => s.settings?.reminderNoticeSeen === true);
  const settings = useAppStore((s) => s.reminderSettings);
  const periods = useAppStore((s) => s.periods);
  const pauses = useAppStore((s) => s.pauses);
  const profile = useAppStore((s) => s.profile);
  const years = useAppStore((s) => s.ramadanYears);
  const makeupDays = useAppStore((s) => s.makeupDays);
  const lastBackup = useAppStore((s) => s.settings?.lastBackupDate ?? null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setTick((n) => n + 1);
    });
    return () => sub.remove();
  }, []);

  const ready = remindersSupported && status === 'ready' && noticeSeen;
  if (__DEV__ && remindersSupported && status === 'ready' && !noticeSeen) console.log('[reminders] waiting: locked-screen notice not confirmed yet');
  let key = '';
  if (ready) {
    const now = new Date();
    const today = localToday(now);
    const left = totals(makeupSummary({ calendar: ramadanDates, years, makeupDays, periods, today })).left;
    const plan = planReminders({
      settings,
      forecast: forecast({
        periods,
        answeredCycleLength: profile?.cycleLength ?? null,
        answeredLastPeriodStart: profile?.lastPeriodStart ?? null,
        pauses,
        today,
      }),
      makeupLeft: left,
      ramadan: ramadanDates,
      today,
      nowMinutes: now.getHours() * 60 + now.getMinutes(),
      backupDue: backupDueDate(lastBackup, profile?.onboardedAt ? localToday(new Date(profile.onboardedAt)) : null),
    });
    key = JSON.stringify(
      plan.map((p) => {
        const d = parseIsoDate(p.date)!;
        return [
          t(`reminders.notify.${p.kind}.title`),
          t(`reminders.notify.${p.kind}.body`, { count: left }),
          new Date(d.year, d.month - 1, d.day, p.hour, p.minute).getTime(),
        ];
      }),
    );
  }
  const channel = t('reminders.channel');

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      try {
        const permission = await reminderPermission(channel);
        if (__DEV__) console.log('[reminders] permission:', permission);
        if (permission !== 'granted' || cancelled) return;
        const items = (JSON.parse(key) as [string, string, number][]).map(([title, body, at]) => ({ title, body, at: new Date(at) }));
        const waiting = await replaceReminders(items, channel);
        // Only counts and times while testing, never health data.
        if (__DEV__ && waiting !== null) console.log('[reminders] planned:', items.length, 'waiting on phone:', waiting);
      } catch (e) {
        // Reminders are extra: if the phone refuses, the app keeps working.
        if (__DEV__) console.warn('[reminders] failed:', String(e));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, key, channel, tick]);

  return null;
}
