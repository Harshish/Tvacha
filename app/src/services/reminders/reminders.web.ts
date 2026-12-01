import type { ReminderScheduler } from '@/domain/ports';

// Browser preview keeps the planner schedule, but does not deliver phone notifications.
export const reminderScheduler: ReminderScheduler = {
  sync: async () => '',
  watchTaps: () => () => {},
};
