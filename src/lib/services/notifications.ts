import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';

// Local reminders, made on the phone only (no server, no push).
// The browser version has no reminders, so every call does nothing there.
export const remindersSupported = Platform.OS === 'ios' || Platform.OS === 'android';
const channelId = 'reminders';

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';
export type ScheduledReminder = { title: string; body: string; at: Date };

let ready: Promise<void> | null = null;

// Show reminders even while the app is open. Android needs a channel before it can ask.
function setup(channelName: string): Promise<void> {
  ready ??= (async () => {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(channelId, {
        name: channelName,
        importance: AndroidImportance.DEFAULT,
      });
    }
  })();
  return ready;
}

function toState(p: Notifications.NotificationPermissionsStatus): PermissionState {
  if (p.granted || p.ios?.status === IosAuthorizationStatus.PROVISIONAL) return 'granted';
  return p.status === 'undetermined' ? 'undetermined' : 'denied';
}

export async function reminderPermission(channelName: string): Promise<PermissionState> {
  if (!remindersSupported) return 'unsupported';
  await setup(channelName);
  return toState(await Notifications.getPermissionsAsync());
}

export async function askReminderPermission(channelName: string): Promise<PermissionState> {
  if (!remindersSupported) return 'unsupported';
  await setup(channelName);
  return toState(await Notifications.requestPermissionsAsync());
}

// Replaces every waiting reminder with this list. Called after every change.
const planPrefix = 'plan-'; // reminders planned from her settings
let queue: Promise<unknown> = Promise.resolve(); // one change at a time, so runs never overlap
let lastPlan = ''; // the plan the phone holds now

// Replaces the planned reminders with this list. The test reminder is left alone.
// Returns how many planned reminders the phone holds, or null when nothing had changed.
export function replaceReminders(items: readonly ScheduledReminder[], channelName: string): Promise<number | null> {
  const run = queue.then(async () => {
    if (!remindersSupported) return 0;
    const plan = JSON.stringify(items.map((i) => [i.title, i.body, i.at.getTime()]));
    const held = (await Notifications.getAllScheduledNotificationsAsync()).filter((n) => n.identifier.startsWith(planPrefix));
    if (plan === lastPlan && held.length === items.length) return null;
    await setup(channelName);
    for (const n of held) await Notifications.cancelScheduledNotificationAsync(n.identifier);
    for (const [index, item] of items.entries()) {
      await Notifications.scheduleNotificationAsync({
        identifier: `${planPrefix}${index}`,
        content: { title: item.title, body: item.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: item.at, channelId },
      });
    }
    lastPlan = plan;
    return (await Notifications.getAllScheduledNotificationsAsync()).filter((n) => n.identifier.startsWith(planPrefix)).length;
  });
  queue = run.catch(() => undefined);
  return run;
}

// A test reminder one minute from now, so she can lock the phone and see how it looks.
export async function sendTestReminder(title: string, body: string, channelName: string): Promise<void> {
  if (!remindersSupported) return;
  await setup(channelName);
  await Notifications.scheduleNotificationAsync({
    identifier: 'test',
    content: { title, body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 60, channelId },
  });
}

// Removes every reminder the app has planned on the phone, when she deletes all her data.
export function cancelAllReminders(): Promise<void> {
  const run = queue.then(async () => {
    if (!remindersSupported) return;
    await Notifications.cancelAllScheduledNotificationsAsync();
    lastPlan = '';
  });
  queue = run.catch(() => undefined);
  return run;
}
