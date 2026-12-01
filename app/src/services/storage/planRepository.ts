import storage from '@react-native-async-storage/async-storage';

import { emptyPlan } from '@/domain/plan';
import type { PlanRepository } from '@/domain/ports';
import type { Occurrence, Plan } from '@/domain/types';

// The plan lives in one row; each occurrence in a row of its own, so history grows without rewriting the plan.
const planKey = 'tvacha.plan.v2';
const historyPrefix = 'tvacha.occurrence.v2:';
// shortcut: stay below Android's per-row read limit; split large recipe libraries into rows if needed.
const maxRowLength = 500_000;

type StoredPlan = Omit<Plan, 'history'>;

async function read(): Promise<Plan> {
  const [raw, keys] = await Promise.all([storage.getItem(planKey), storage.getAllKeys()]);
  const plan: StoredPlan = raw === null ? emptyPlan : JSON.parse(raw);
  if (![plan?.routines, plan?.steps, plan?.recipes, plan?.shopping].every(Array.isArray)) {
    throw new Error('Invalid plan');
  }
  const historyKeys = keys.filter(key => key.startsWith(historyPrefix));
  const history = historyKeys.length
    ? (await storage.multiGet(historyKeys)).map(([, value]): Occurrence => {
        const item = value === null ? null : JSON.parse(value);
        if (!Array.isArray(item?.steps)) throw new Error('Invalid occurrence');
        return item;
      })
    : [];
  return { ...plan, history };
}

async function write(key: string, value: StoredPlan | Occurrence) {
  const json = JSON.stringify(value);
  if (json.length > maxRowLength) return false;
  await storage.setItem(key, json);
  return true;
}

export const planRepository: PlanRepository = {
  read,
  writePlan: ({ routines, steps, recipes, shopping, shoppingReminder }) =>
    write(planKey, { routines, steps, recipes, shopping, shoppingReminder }),
  writeOccurrence: occurrence =>
    write(`${historyPrefix}${occurrence.routineId}:${occurrence.date}`, occurrence),
};
