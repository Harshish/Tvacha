import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { plural, totalMinutes } from './chain';
import { reminds } from './schedule';
import type { Routine } from './store';

// Local notifications: a weekly reminder per chosen day, and an alert when a running step's timer ends.
// Browsers can't schedule them, so on the web these do nothing and the run screen's own alarm is all there is.

const supported = Platform.OS !== 'web';
const reminderChannel = 'routine-reminders';
const alarmChannel = 'step-timers';
const alarmId = 'step-timer';

type Data = { kind: 'reminder' | 'step'; routineId: string };

export function setUpNotifications() {
  if (!supported) return;
  Notifications.setNotificationHandler({
    // The run screen rings its own alarm while it's open, so a step alert only shows when the app is away.
    handleNotification: async notification => {
      const step = (notification.request.content.data as Partial<Data>)?.kind === 'step';
      return {
        shouldShowBanner: !step,
        shouldShowList: !step,
        shouldPlaySound: !step,
        shouldSetBadge: false,
      };
    },
  });
  if (Platform.OS === 'android') {
    void Notifications.setNotificationChannelAsync(reminderChannel, {
      name: 'Routine reminders',
      importance: Notifications.AndroidImportance.HIGH,
    }).catch(() => {});
    void Notifications.setNotificationChannelAsync(alarmChannel, {
      name: 'Step timers',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 600, 300, 600, 300, 600],
    }).catch(() => {});
  }
}

async function allowed(ask: boolean) {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !ask || !current.canAskAgain) return current.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

const reminderId = (routineId: string, day: number) => `reminder-${routineId}-${day}`;

export async function cancelReminders(routineId: string) {
  if (!supported) return;
  await Promise.all(
    [0, 1, 2, 3, 4, 5, 6].map(day =>
      Notifications.cancelScheduledNotificationAsync(reminderId(routineId, day)).catch(() => {}),
    ),
  );
}

// Replaces the routine's reminders with ones for its schedule. False when notifications aren't allowed.
export async function scheduleReminders(routine: Routine): Promise<boolean> {
  if (!supported) return true;
  await cancelReminders(routine.id);
  const { schedule } = routine;
  if (!reminds(schedule)) return true;
  if (!(await allowed(true))) return false;
  const minutes = totalMinutes(routine.steps);
  const body = routine.steps.length
    ? `Time for your routine: ${plural(routine.steps.length, 'step')}, ${minutes} min.`
    : 'Time for your routine.';
  await Promise.all(
    schedule.days.map(day =>
      Notifications.scheduleNotificationAsync({
        identifier: reminderId(routine.id, day),
        content: {
          title: routine.name,
          body,
          sound: true,
          data: { kind: 'reminder', routineId: routine.id } satisfies Data,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          // Expo counts Sunday as 1.
          weekday: day + 1,
          hour: schedule.hour,
          minute: schedule.minute,
          channelId: reminderChannel,
        },
      }),
    ),
  );
  return true;
}

// Alerts in `seconds`, for when the app is in the background as a step's timer runs out.
export async function scheduleStepAlarm(routine: Routine, stepName: string, seconds: number) {
  if (!supported) return;
  await cancelStepAlarm();
  if (seconds < 1 || !(await allowed(false))) return;
  await Notifications.scheduleNotificationAsync({
    identifier: alarmId,
    content: {
      title: `${stepName}: time's up`,
      body: `${routine.name} is ready for the next step.`,
      sound: true,
      data: { kind: 'step', routineId: routine.id } satisfies Data,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.round(seconds),
      channelId: alarmChannel,
    },
  });
}

export async function cancelStepAlarm() {
  if (!supported) return;
  await Notifications.cancelScheduledNotificationAsync(alarmId).catch(() => {});
}

// Asks once, when a routine starts, so step alerts can reach a locked phone.
export async function askForAlerts() {
  if (!supported) return;
  await allowed(true).catch(() => false);
}

// Calls `open` with the routine of a tapped reminder, including one that launched the app. A tapped step alert
// just brings the app back to the run screen it came from.
// The web has no notifications, so there the hook is a no-op; the platform never changes at run time.
export const useOpenFromNotification: (open: (routineId: string) => void) => void = supported
  ? open => {
      const response = Notifications.useLastNotificationResponse();
      useEffect(() => {
        if (!response) return;
        const data = response.notification.request.content.data as Partial<Data>;
        if (
          response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER &&
          data?.kind === 'reminder' &&
          typeof data.routineId === 'string'
        ) {
          open(data.routineId);
        }
        Notifications.clearLastNotificationResponse();
        // Only a new response opens a routine.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [response]);
    }
  : () => {};
