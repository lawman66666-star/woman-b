import { useEffect, useState } from 'react';
import { Linking } from 'react-native';

import { goBack } from '@/components/goBack';
import { SaveErrorNotice } from '@/components/SaveErrorNotice';
import { Button, Card, Checkbox, Screen, StateView, Stepper, Text } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { reminderDailyDefaultTime, reminderMinuteStep } from '@/lib/rules/limits';
import type { ReminderProblem, ReminderSetting } from '@/lib/rules/reminders';
import {
  askReminderPermission,
  reminderPermission,
  remindersSupported,
  sendTestReminder,
  type PermissionState,
} from '@/lib/services/notifications';
import { useAppStore } from '@/lib/store';

// Reminders: which ones she gets, and at what time.
export default function RemindersScreen() {
  const { t } = useTranslation();
  const status = useAppStore((s) => s.status);
  const settings = useAppStore((s) => s.reminderSettings);
  const noticeSeen = useAppStore((s) => s.settings?.reminderNoticeSeen === true);
  const markReminderNoticeSeen = useAppStore((s) => s.markReminderNoticeSeen);
  const [permission, setPermission] = useState<PermissionState | null>(null);
  const [test, setTest] = useState<'sent' | 'failed' | null>(null);
  const channel = t('reminders.channel');

  useEffect(() => {
    reminderPermission(channel).then(setPermission, () => setPermission('denied'));
  }, [channel]);

  async function turnOn() {
    if (!(await markReminderNoticeSeen())) return;
    setPermission(await askReminderPermission(channel).catch((): PermissionState => 'denied'));
  }

  async function testReminder() {
    try {
      await sendTestReminder(t('reminders.notify.periodSoon.title'), t('reminders.notify.periodSoon.body'), channel);
      if (__DEV__) console.log('[reminders] test reminder set for', new Date(Date.now() + 60000).toLocaleTimeString());
      setTest('sent');
    } catch (e) {
      if (__DEV__) console.warn('[reminders] test failed:', String(e));
      setTest('failed');
    }
  }

  return (
    <Screen>
      <Button label={t('periods.back')} variant="secondary" onPress={() => goBack()} />
      <Text variant="title">{t('reminders.title')}</Text>
      <StateView status={status}>
        {!remindersSupported ? <Text muted>{t('reminders.phoneOnly')}</Text> : null}

        {!noticeSeen ? (
          <Card tone="accent">
            <Text variant="heading">{t('reminders.noticeTitle')}</Text>
            <Text>{t('reminders.noticeBody')}</Text>
            <Button label={t('reminders.noticeOk')} onPress={turnOn} />
          </Card>
        ) : permission === 'denied' ? (
          <Card tone="accent">
            <Text>{t('reminders.denied')}</Text>
            <Button label={t('reminders.openSettings')} variant="secondary" onPress={() => Linking.openSettings()} />
          </Card>
        ) : permission === 'undetermined' ? (
          <Button label={t('reminders.allow')} onPress={turnOn} />
        ) : permission === 'granted' ? (
          <Card tone="success">
            <Text>{t('reminders.working')}</Text>
            <Button label={t('reminders.test')} variant="secondary" onPress={testReminder} />
            {test ? <Text accessibilityLiveRegion="polite">{t(`reminders.test_${test}`)}</Text> : null}
          </Card>
        ) : null}

        <Text muted>{t('reminders.intro')}</Text>
        {settings.map((s) => (
          <ReminderCard key={s.kind} setting={s} />
        ))}
        <SaveErrorNotice />
        <Text muted>{t('reminders.backupLater')}</Text>
      </StateView>
    </Screen>
  );
}

function ReminderCard({ setting: s }: { setting: ReminderSetting }) {
  const { t } = useTranslation();
  const saveReminderSetting = useAppStore((st) => st.saveReminderSetting);
  const [edited, setEdited] = useState<{ hour: number; minute: number } | null>(null);
  const [problem, setProblem] = useState<ReminderProblem | null>(null);
  const [saved, setSaved] = useState(false);
  const time = edited ?? (s.hour === null ? null : { hour: s.hour, minute: s.minute });

  async function save(change: Partial<Omit<ReminderSetting, 'kind'>>) {
    const result = await saveReminderSetting(s.kind, change);
    setProblem(result.problems[0] ?? null);
    setSaved(result.saved);
    if (result.saved) setEdited(null);
  }

  return (
    <Card tone="surfaceSoft">
      <Text variant="heading">{t(`reminders.kinds.${s.kind}.name`)}</Text>
      <Text muted>{t(`reminders.kinds.${s.kind}.when`)}</Text>
      <Checkbox label={t('reminders.on')} checked={s.enabled} onChange={(enabled) => save({ enabled })} />

      {time === null ? (
        <Button label={t('reminders.pickTime')} variant="secondary" onPress={() => setEdited(reminderDailyDefaultTime)} />
      ) : (
        <>
          <Text>{t('reminders.time', { time: clock(time.hour, time.minute, t) })}</Text>
          <Stepper
            value={time.hour}
            min={0}
            max={23}
            onChange={(hour) => setEdited({ ...time, hour })}
            unit={t('reminders.hourUnit')}
            display={clock(time.hour, null, t)}
            label={t('reminders.hour')}
            decreaseLabel={t('reminders.hourDown')}
            increaseLabel={t('reminders.hourUp')}
          />
          <Stepper
            value={time.minute}
            min={0}
            max={55}
            step={reminderMinuteStep}
            onChange={(minute) => setEdited({ ...time, minute })}
            unit={t('reminders.minuteUnit')}
            label={t('reminders.minute')}
            decreaseLabel={t('reminders.minuteDown')}
            increaseLabel={t('reminders.minuteUp')}
          />
          {edited ? (
            <Button
              label={t('reminders.saveTime')}
              onPress={() => save({ ...edited, ...(s.hour === null ? { enabled: true } : {}) })}
            />
          ) : null}
        </>
      )}
      {problem ? <Text>{t(`reminders.problem.${problem}`)}</Text> : saved ? <Text muted>{t('reminders.saved')}</Text> : null}
    </Card>
  );
}

// 12-hour time with a clear part of the day, e.g. "9:05 مساءً". Hour alone when minute is null.
function clock(hour: number, minute: number | null, t: (key: string) => string): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  const part = hour === 0 ? 'midnight' : hour < 12 ? 'am' : hour === 12 ? 'noon' : 'pm';
  const time = minute === null ? String(h) : `${h}:${String(minute).padStart(2, '0')}`;
  return `${time} ${t(`reminders.dayPart.${part}`)}`;
}
