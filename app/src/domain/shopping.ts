import { dateKey, timeKey, validTime } from './calendar';
import type { Plan } from './types';

export const addShoppingItems = (plan: Plan, labels: string[]): Plan => ({
  ...plan,
  shopping: [
    ...plan.shopping,
    ...labels.map((label, i) => ({ id: plan.shopping.length + i + 1, label, checked: false })),
  ],
});

export const toggleShoppingItem = (plan: Plan, id: number): Plan => ({
  ...plan,
  shopping: plan.shopping.map(item =>
    item.id === id ? { ...item, checked: !item.checked } : item,
  ),
});

export const setShoppingReminder = (plan: Plan, date: number | undefined): Plan => ({
  ...plan,
  shoppingReminder: date,
});

export const itemsLeft = (plan: Plan) => plan.shopping.filter(item => !item.checked).length;

export const addedMessage = (count: number) =>
  count === 1 ? 'Added to your list' : `${count} items added to your list`;

// The reminder still to come, if any.
export const upcomingReminder = (reminder: number | undefined, now: Date) =>
  reminder !== undefined && reminder > now.getTime() ? new Date(reminder) : undefined;

// Parses a `YYYY-MM-DD` day and `HH:MM` time into a future timestamp, or undefined when invalid or past.
export function parseReminder(day: string, time: string, now = Date.now()) {
  const date = new Date(`${day}T${time}:00`);
  const valid =
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    validTime(time) &&
    Number.isFinite(+date) &&
    dateKey(date) === day &&
    timeKey(date) === time &&
    +date > now;
  return valid ? +date : undefined;
}
