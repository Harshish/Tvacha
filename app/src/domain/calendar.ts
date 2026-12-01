// Dates, weekdays and clock times as the planner stores them: local `YYYY-MM-DD` and 24-hour `HH:MM`.

export const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// Monday-first display order of `Date.getDay()` values.
export const weekOrder = [1, 2, 3, 4, 5, 6, 0];

export const pad = (number: number) => String(number).padStart(2, '0');
export const validTime = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
export const dateKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const timeKey = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export const addDays = (date: Date, offset: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + offset);
  return next;
};

// Evening covers 17:00 to 04:59.
export const isEvening = (now: Date) => now.getHours() >= 17 || now.getHours() < 5;

// The weekday names in `selected`, Monday first.
export const weekdayNames = (selected: number[]) =>
  weekOrder.filter(day => selected.includes(day)).map(day => days[day]);

// "a", "a and b", "a, b and c".
export const listNames = (names: string[]) =>
  names.length < 2
    ? names.join('')
    : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
