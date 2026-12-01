import storage from '@react-native-async-storage/async-storage';

import { storagePrefix } from '@/brand/identity';

// Routines live on the device only.

export type Step = { id: string; name: string; minutes: number };

// Sunday is 0, as Date.getDay() counts.
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
// The days a routine is for, and when on those days to remind. No days: any day, no reminder.
export type Schedule = { days: Weekday[]; hour: number; minute: number };

export type Routine = { id: string; name: string; steps: Step[]; schedule?: Schedule };

const key = `${storagePrefix}.routines.v1`;

export const stepId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

// Early routines stored steps as bare names; read those as two-minute steps.
type StoredStep = string | Partial<Step>;
const toStep = (step: StoredStep, i: number): Step =>
  typeof step === 'string'
    ? { id: `s${i}`, name: step, minutes: 2 }
    : { id: step.id ?? `s${i}`, name: step.name ?? '', minutes: step.minutes ?? 2 };

export async function loadRoutines(): Promise<Routine[]> {
  const raw = await storage.getItem(key);
  if (!raw) return [];
  const stored = JSON.parse(raw) as (Omit<Routine, 'steps'> & { steps: StoredStep[] })[];
  return stored.map(routine => ({ ...routine, steps: routine.steps.map(toStep) }));
}

// Adds the routine, or replaces the one with its id.
export async function saveRoutine(routine: Routine): Promise<void> {
  const routines = await loadRoutines();
  const index = routines.findIndex(item => item.id === routine.id);
  if (index === -1) routines.push(routine);
  else routines[index] = routine;
  await storage.setItem(key, JSON.stringify(routines));
}

export async function deleteRoutine(id: string): Promise<void> {
  const routines = await loadRoutines();
  await storage.setItem(key, JSON.stringify(routines.filter(item => item.id !== id)));
}
