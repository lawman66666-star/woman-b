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
// Returns how many reminders the phone now holds.
export async function replaceReminders(items: readonly ScheduledReminder[], channelName: string): Promise<number> {
  if (!remindersSupported) return 0;
  await setup(channelName);
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const item of items) {
    await Notifications.scheduleNotificationAsync({
      content: { title: item.title, body: item.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: item.at, channelId },
    });
  }
  return (await Notifications.getAllScheduledNotificationsAsync()).length;
}

// A test reminder one minute from now, so she can lock the phone and see how it looks.
export async function sendTestReminder(title: string, body: string, channelName: string): Promise<void> {
  if (!remindersSupported) return;
  await setup(channelName);
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 60, channelId },
  });
}
