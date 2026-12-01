import storage from '@react-native-async-storage/async-storage';

// Routines live on the device only.

export type Routine = { id: string; name: string; steps: string[] };

const key = 'tvacha.routines.v1';

export async function loadRoutines(): Promise<Routine[]> {
  const raw = await storage.getItem(key);
  return raw ? JSON.parse(raw) : [];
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
