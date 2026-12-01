import { adoptStarter, starterSteps } from '@/domain/starter';
import { RoutineSteps } from '@/features/routines/components/RoutineSteps';
import { useNavigator } from '@/navigation/NavigationContext';
import { useRoutes } from '@/navigation/useRoutes';
import { useCatalog } from '@/state/CatalogContext';
import { usePlan } from '@/state/PlanContext';
import { Notice } from '@/ui';

import { SuitabilityCheck } from './SuitabilityCheck';

// The reviewed starter behind its suitability check. Adopting it adds the routine and opens it.
export function GuidanceScreen() {
  const { plan, saving, commit } = usePlan();
  const { starter } = useCatalog();
  const { replace } = useNavigator();
  const routes = useRoutes();
  if (!starter) return <Notice>No reviewed starter is available.</Notice>;

  function adopt() {
    if (!starter) return;
    const { plan: next, routine, renamed } = adoptStarter(plan, starter);
    commit(next, {
      toast: renamed.length ? `Routine added. ${renamed.join('; ')} here.` : 'Routine added',
      done: () => replace({ screen: 'routine', id: routine.id }),
    });
  }

  return (
    <SuitabilityCheck
      starter={starter}
      saving={saving}
      create={routes.createRoutine}
      preview={<RoutineSteps steps={starterSteps(starter)} />}
      adopt={adopt}
    />
  );
}
