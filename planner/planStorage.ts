import storage from '@react-native-async-storage/async-storage';
import { emptyPlan, type Occurrence, type Plan } from './planner';

const planKey = 'tvacha.plan.v2';
const historyPrefix = 'tvacha.occurrence.v2:';

export async function readPlan(): Promise<Plan> {
  const [raw, keys] = await Promise.all([storage.getItem(planKey), storage.getAllKeys()]);
  const plan: Omit<Plan, 'history'> = raw === null ? emptyPlan : JSON.parse(raw);
  if (![plan?.routines, plan?.steps, plan?.recipes, plan?.shopping].every(Array.isArray)) throw new Error('Invalid plan');
  const historyKeys = keys.filter(key => key.startsWith(historyPrefix));
  const history = historyKeys.length ? (await storage.multiGet(historyKeys)).map(([, value]): Occurrence => {
    const item = value === null ? null : JSON.parse(value);
    if (!Array.isArray(item?.steps)) throw new Error('Invalid occurrence');
    return item;
  }) : [];
  return { ...plan, history };
}

async function write(key: string, value: Omit<Plan, 'history'> | Occurrence) {
  const json = JSON.stringify(value);
  // shortcut: stay below Android's per-row read limit; split large recipe libraries into rows if needed.
  if (json.length > 500_000) return false;
  await storage.setItem(key, json);
  return true;
}

export function writePlan({ routines, steps, recipes, shopping, shoppingReminder }: Plan) {
  return write(planKey, { routines, steps, recipes, shopping, shoppingReminder });
}

export function writeOccurrence(occurrence: Occurrence) {
  return write(`${historyPrefix}${occurrence.routineId}:${occurrence.date}`, occurrence);
}
