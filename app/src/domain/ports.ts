import type { LibraryRecipe } from './library';
import type { Occurrence, Plan } from './types';

// Boundaries the app depends on. Implementations live in `services/`; state hooks receive them through
// `ServicesProvider`, so they can be swapped without touching screens (dependency inversion).

export interface PlanRepository {
  read(): Promise<Plan>;
  // Each resolves to false when nothing was written because the record is too large.
  writePlan(plan: Plan): Promise<boolean>;
  writeOccurrence(occurrence: Occurrence): Promise<boolean>;
}

export type ReminderTapHandlers = { openRoutine: (id: number) => void; openShopping: () => void };

export interface ReminderScheduler {
  // Brings phone reminders in line with the plan. Resolves to a warning for the person, or ''.
  sync(plan: Plan, askPermission: boolean): Promise<string>;
  // Calls a handler when the person opens a reminder; returns an unsubscribe function.
  watchTaps(handlers: ReminderTapHandlers): () => void;
}

export interface RecipeCatalog {
  fetch(): Promise<LibraryRecipe[]>;
  // Where recipes come from, for diagnostics.
  describe(): string;
}

export type Preference = 'appearance' | 'journalSounds';

export interface PreferenceStore {
  get(key: Preference): Promise<string | null>;
  set(key: Preference, value: string): Promise<void>;
}
