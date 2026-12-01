import { findRoutine } from '@/domain/plan';
import { useNavigator } from '@/navigation/NavigationContext';
import type { RouteOf } from '@/navigation/routes';
import { usePlan } from '@/state/PlanContext';

import { CreateRoutine } from './graph/CreateRoutine';
import { RoutineGraph } from './graph/RoutineGraph';

// Creates the routine with this id, or edits it once it exists.
export function RoutineEditScreen({ route }: { route: RouteOf<'routine-edit'> }) {
  const { plan } = usePlan();
  const { popToRoot } = useNavigator();
  const routine = findRoutine(plan, route.id);
  return routine ? (
    <RoutineGraph routine={routine} onDeleted={popToRoot} />
  ) : (
    <CreateRoutine id={route.id} />
  );
}
