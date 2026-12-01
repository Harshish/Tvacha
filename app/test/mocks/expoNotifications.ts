import type { NotificationRequestInput, NotificationResponse } from 'expo-notifications';

const pending = new Map<string, NotificationRequestInput>();
let allowed = false;
let listener: ((response: NotificationResponse) => void) | undefined;
let lastResponse: NotificationResponse | null = null;

export function resetPhoneNotifications() {
  pending.clear();
  allowed = false;
  lastResponse = null;
}

export const allowPhoneNotifications = () => {
  allowed = true;
};
export const SchedulableTriggerInputTypes = { WEEKLY: 'weekly', DATE: 'date' };
export const IosAuthorizationStatus = { PROVISIONAL: 3 };
export const DEFAULT_ACTION_IDENTIFIER = 'open';
export const setNotificationHandler = () => {};
export const getPermissionsAsync = async () => ({ granted: allowed, canAskAgain: true });
export const requestPermissionsAsync = getPermissionsAsync;
export const getAllScheduledNotificationsAsync = async () => [...pending.values()];
export async function scheduleNotificationAsync(request: NotificationRequestInput) {
  pending.set(request.identifier!, request);
}
export async function cancelScheduledNotificationAsync(id: string) {
  pending.delete(id);
}
export const getLastNotificationResponse = () => lastResponse;
export const clearLastNotificationResponse = () => {
  lastResponse = null;
};
export function addNotificationResponseReceivedListener(callback: typeof listener) {
  listener = callback;
  return {
    remove: () => {
      listener = undefined;
    },
  };
}

export function tapPromptAt(date: Date) {
  if (!allowed) return false;
  const request = [...pending.values()].find(
    ({ trigger }) =>
      trigger &&
      ('date' in trigger
        ? +trigger.date === +date
        : 'weekday' in trigger &&
          trigger.weekday === date.getDay() + 1 &&
          trigger.hour === date.getHours() &&
          trigger.minute === date.getMinutes()),
  );
  if (!request) return false;
  const response = {
    actionIdentifier: DEFAULT_ACTION_IDENTIFIER,
    notification: { date: +date, request },
  } as NotificationResponse;
  lastResponse = response;
  listener?.(response);
  return true;
}
