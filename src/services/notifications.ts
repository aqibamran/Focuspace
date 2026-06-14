// src/services/notifications.ts — local notifications for slot switches and
// block alarms. All calls are guarded: in Expo Go (esp. Android SDK 53+)
// scheduled notifications may be unavailable — the in-app alarm UI still works.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Block } from '../types/models';
import { fmtRange } from '../logic/time';

let ready = false;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function ensurePermissions(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Cadence alerts',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 100, 200],
      });
    }
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted) {
      ready = true;
      return true;
    }
    const req = await Notifications.requestPermissionsAsync();
    ready = req.granted;
    return ready;
  } catch {
    ready = false;
    return false;
  }
}

async function scheduleAt(date: Date, title: string, body: string, data: Record<string, unknown>): Promise<void> {
  if (!ready || date.getTime() <= Date.now()) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true, data },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    });
  } catch {
    // Expo Go on Android: scheduled notifications unsupported — ignore.
  }
}

/** Cancel + reschedule alarms for all upcoming blocks of the day. Call after
 *  any block edit. */
export async function rescheduleBlockAlarms(blocks: Block[]): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    return;
  }
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (const b of blocks) {
    if (b.status !== 'upcoming' || !b.alarm) continue;
    const startAt = new Date(midnight.getTime() + (b.alarmAtMin ?? b.startMin) * 60000);
    await scheduleAt(startAt, `It's time: ${b.name}`, fmtRange(b.startMin, b.endMin), { blockId: b.id, kind: 'block-alarm' });
    if (b.prealert) {
      const pre = new Date(startAt.getTime() - 5 * 60000);
      await scheduleAt(pre, `${b.name} in 5 minutes`, 'Wrap up what you’re doing.', { blockId: b.id, kind: 'pre-alert' });
    }
    if (b.endNudge) {
      const end = new Date(midnight.getTime() + b.endMin * 60000);
      await scheduleAt(end, `${b.name} block ends now`, 'Nice work — time to wrap up.', { blockId: b.id, kind: 'end-nudge' });
    }
  }
}

/** One-shot notification for the next slot switch of a running session, so a
 *  backgrounded session still alerts. Re-arm after every switch. */
export async function armSlotSwitch(slotEndsAt: number, nextLabel: string): Promise<void> {
  await scheduleAt(new Date(slotEndsAt), 'Switch!', `Next up: ${nextLabel}`, { kind: 'slot-switch' });
}

export async function cancelAll(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // ignore
  }
}
