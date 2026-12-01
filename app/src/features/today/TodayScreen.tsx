import { useWindowDimensions } from 'react-native';

import { dateKey } from '@/domain/calendar';
import { occurrenceFor, streak } from '@/domain/history';
import { activeRoutines } from '@/domain/plan';
import { isScheduledOn } from '@/domain/routines';
import { itemsLeft } from '@/domain/shopping';
import { RoutineList } from '@/features/routines/components/RoutineList';
import { StartOptions, useHasStartOptions } from '@/features/routines/components/StartOptions';
import { useNavigator } from '@/navigation/NavigationContext';
import { useRoutes } from '@/navigation/useRoutes';
import { useNow } from '@/state/clock';
import { usePlan } from '@/state/PlanContext';
import { layout } from '@/theme';
import { Section } from '@/ui';

import { NotebookBand } from './components/NotebookBand';
import { ScheduleBand } from './components/ScheduleBand';
import { TodayHero } from './components/TodayHero';

// The journal's front page: greeting and progress, today's schedule, then the notebook.
export function TodayScreen() {
  const { plan } = usePlan();
  const { now } = useNow();
  const { openTab } = useNavigator();
  const routes = useRoutes();
  const hasStartOptions = useHasStartOptions();
  const { width, fontScale } = useWindowDimensions();
  const wide = width / fontScale >= layout.wideNavigation;
  const active = activeRoutines(plan);
  const scheduled = active
    .filter(item => isScheduledOn(item, now))
    .sort((a, b) => a.time.localeCompare(b.time));
  const today = dateKey(now);
  const done = scheduled.filter(
    item => occurrenceFor(plan, item.id, today)?.status === 'Completed',
  ).length;
  return (
    <>
      <TodayHero
        now={now}
        wide={wide}
        done={done}
        total={scheduled.length}
        streak={streak(plan.history, now)}
        routines={active}
        history={plan.history}
        actions={{
          createRoutine: routes.createRoutine,
          createRecipe: routes.createRecipe,
          openShopping: () => openTab('shopping'),
          openHistory: () => openTab('history'),
        }}
      />
      <ScheduleBand count={scheduled.length} wide={wide}>
        <RoutineList routines={scheduled} today />
      </ScheduleBand>
      {hasStartOptions && (
        <Section style={{ paddingVertical: 24 }}>
          <StartOptions />
        </Section>
      )}
      <NotebookBand
        wide={wide}
        recipeCount={plan.recipes.length}
        shoppingCount={itemsLeft(plan)}
        openRecipes={() => openTab('recipes')}
        openShopping={() => openTab('shopping')}
      />
    </>
  );
}
