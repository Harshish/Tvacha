import type { Routine, Schedule, Weekday } from './store';

// Days and reminder times, without the device side effects (see reminders.ts).

export const dayNames = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

// The week as the day picker lays it out, Monday first.
export const week: Weekday[] = [1, 2, 3, 4, 5, 6, 0];
const weekdays: Weekday[] = [1, 2, 3, 4, 5];

// New routines remind every day at 7:00.
export const defaultSchedule = (): Schedule => ({ days: [...week], hour: 7, minute: 0 });

export const toggleDay = (days: Weekday[], day: Weekday): Weekday[] =>
  days.includes(day)
    ? days.filter(d => d !== day)
    : week.filter(d => d === day || days.includes(d));

// Minutes past midnight, moved by `delta` and wrapped around the day.
export function shiftTime(schedule: Schedule, delta: number): Schedule {
  const total = (((schedule.hour * 60 + schedule.minute + delta) % 1440) + 1440) % 1440;
  return { ...schedule, hour: Math.floor(total / 60), minute: total % 60 };
}

export const formatTime = (hour: number, minute: number) => {
  const h = hour % 12 || 12;
  return `${h}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
};

export function daysLabel(days: Weekday[]): string {
  if (days.length === 7) return 'Every day';
  const set = new Set(days);
  if (days.length === 5 && weekdays.every(d => set.has(d))) return 'Weekdays';
  if (days.length === 2 && set.has(0) && set.has(6)) return 'Weekends';
  return week
    .filter(d => set.has(d))
    .map(d => dayNames[d].slice(0, 3))
    .join(', ');
}

export const reminds = (schedule?: Schedule): schedule is Schedule => !!schedule?.days.length;

// "Every day · 7:00 AM", or undefined when the routine has no days.
export const scheduleLabel = (schedule?: Schedule) =>
  reminds(schedule)
    ? `${daysLabel(schedule.days)} · ${formatTime(schedule.hour, schedule.minute)}`
    : undefined;

// Routines without days belong to every day.
export const dueOn = (routine: Routine, date: Date) =>
  !reminds(routine.schedule) || routine.schedule.days.includes(date.getDay() as Weekday);

// This week's dates, Monday to Sunday, for the day picker's calendar pages.
export function weekDates(today: Date): { day: Weekday; date: Date }[] {
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  monday.setDate(monday.getDate() - ((today.getDay() + 6) % 7));
  return week.map((day, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    return { day, date };
  });
}

const shortMonth = (date: Date) => date.toLocaleString('en', { month: 'short' });

// "Nov 30 to Dec 6", or "Dec 7 to 13" within one month.
export function weekRange(dates: Date[]): string {
  const first = dates[0];
  const last = dates[dates.length - 1];
  const end =
    first.getMonth() === last.getMonth()
      ? `${last.getDate()}`
      : `${shortMonth(last)} ${last.getDate()}`;
  return `${shortMonth(first)} ${first.getDate()} to ${end}`;
}
