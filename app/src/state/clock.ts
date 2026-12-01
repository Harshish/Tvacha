import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { dateKey } from '@/domain/calendar';

const tickMs = 15_000;

// The planner's "now". It only moves when something on screen depends on it: a new day, a shopping reminder
// coming due, or the app returning to the foreground. Screens can also move it after recording.
export function useClock(shoppingReminder?: number) {
  const [now, setNow] = useState(() => new Date());
  const reminder = useRef(shoppingReminder);
  useEffect(() => {
    reminder.current = shoppingReminder;
  }, [shoppingReminder]);
  useEffect(() => {
    const timer = setInterval(() => {
      const next = new Date();
      const due = reminder.current;
      setNow(prev =>
        dateKey(prev) !== dateKey(next) || (due !== undefined && +prev < due && +next >= due)
          ? next
          : prev,
      );
    }, tickMs);
    const state = AppState.addEventListener('change', status => {
      if (status === 'active') setNow(new Date());
    });
    return () => {
      clearInterval(timer);
      state.remove();
    };
  }, []);
  return { now, setNow };
}

export type Clock = ReturnType<typeof useClock>;
export const ClockContext = createContext<Clock>({ now: new Date(), setNow: () => {} });
export const useNow = () => useContext(ClockContext);
