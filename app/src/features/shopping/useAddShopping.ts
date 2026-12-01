import { addedMessage, addShoppingItems } from '@/domain/shopping';
import { usePlan } from '@/state/PlanContext';

// Adds items to the shopping list with a confirmation; `done` runs once they are saved.
export function useAddShopping() {
  const { plan, commit } = usePlan();
  return (labels: string[], done: () => void) =>
    commit(addShoppingItems(plan, labels), { done, toast: addedMessage(labels.length) });
}
