import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { ReminderScheduler } from '@/domain/ports';
import type { Plan } from '@/domain/types';

const prefix = 'tvacha:';
const channelId = 'planner';
// iOS only retains 64 pending local notifications per app.
const iosPendingLimit = 64;

type Request = Omit<Notifications.NotificationRequestInput, 'identifier'>;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Every reminder the plan asks for, keyed by an identifier that changes whenever its schedule does.
function desiredReminders(plan: Plan) {
  const desired = new Map<string, Request>();
  for (const routine of plan.routines) {
    if (!routine.reminder || !routine.steps.length) continue;
    const [hour, minute] = routine.time.split(':').map(Number);
    for (const day of routine.days) {
      desired.set(`${prefix}routine:${routine.id}:${day}:${routine.time}`, {
        content: {
          title: 'Routine reminder',
          body: 'Open Tvacha to follow your routine.',
          data: { routineId: routine.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          channelId,
          weekday: day + 1,
          hour,
          minute,
        },
      });
    }
  }
  if (plan.shoppingReminder !== undefined && plan.shoppingReminder > Date.now()) {
    desired.set(`${prefix}shopping:${plan.shoppingReminder}`, {
      content: { title: 'Shopping reminder', body: 'Your shopping list is ready in Tvacha.' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        channelId,
        date: plan.shoppingReminder,
      },
    });
  }
  return desired;
}

async function sync(plan: Plan, askPermission: boolean) {
  const desired = desiredReminders(plan);
  const pending = (await Notifications.getAllScheduledNotificationsAsync()).filter(
    ({ identifier }) => identifier.startsWith(prefix),
  );
  for (const { identifier } of pending) {
    if (!desired.has(identifier)) await Notifications.cancelScheduledNotificationAsync(identifier);
  }
  if (desired.size === 0) return '';
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(channelId, {
      name: 'Planner reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  let permission = await Notifications.getPermissionsAsync();
  if (askPermission && !permission.granted && permission.canAskAgain) {
    permission = await Notifications.requestPermissionsAsync();
  }
  if (
    !permission.granted &&
    permission.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL
  ) {
    return 'Notifications are off in phone settings. Your schedule still works.';
  }
  if (Platform.OS === 'ios' && desired.size > iosPendingLimit) {
    return 'Too many reminder days for this phone. Turn off another reminder to make room.';
  }
  const existing = new Set(pending.map(({ identifier }) => identifier));
  for (const [identifier, request] of desired) {
    if (!existing.has(identifier))
      await Notifications.scheduleNotificationAsync({ ...request, identifier });
  }
  return '';
}

const watchTaps: ReminderScheduler['watchTaps'] = ({ openRoutine, openShopping }) => {
  function handle(response: Notifications.NotificationResponse | null) {
    if (!response) return;
    const { identifier, content } = response.notification.request;
    if (
      !identifier.startsWith(prefix) ||
      response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER
    ) {
      return;
    }
    Notifications.clearLastNotificationResponse();
    const id = content.data?.routineId;
    if (typeof id === 'number') openRoutine(id);
    else if (identifier.startsWith(`${prefix}shopping:`)) openShopping();
  }
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  handle(Notifications.getLastNotificationResponse());
  return () => subscription.remove();
};

export const reminderScheduler: ReminderScheduler = { sync, watchTaps };
