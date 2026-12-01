import storage from '@react-native-async-storage/async-storage';

import { storagePrefix } from '@/brand/identity';

import type { DoneLog } from './progress';

// The done log lives on the device only.

const key = `${storagePrefix}.done.v1`;

export async function loadDoneLog(): Promise<DoneLog> {
  const raw = await storage.getItem(key);
  return raw ? JSON.parse(raw) : {};
}

export const saveDoneLog = (log: DoneLog) => storage.setItem(key, JSON.stringify(log));
