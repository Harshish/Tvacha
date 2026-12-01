import { Reveal } from '@/motion';
import { useRoutes } from '@/navigation/useRoutes';
import { usePlan } from '@/state/PlanContext';
import { usePalette } from '@/theme';
import { Button, ChapterTitle, Row } from '@/ui';

import { RoutineList } from './components/RoutineList';
import { StartOptions, useHasStartOptions } from './components/StartOptions';

// Every routine, to edit or create.
export function RoutinesScreen() {
  const t = usePalette();
  const { plan } = usePlan();
  const routes = useRoutes();
  const hasStartOptions = useHasStartOptions();
  return (
    <>
      <ChapterTitle
        title="Routines"
        hindi="दिनचर्या"
        eyebrow="Daily practice"
        color={t.accent}
        sprig="aloe"
        detail="Each routine with its steps, days and time."
      />
      <Reveal delay={80}>
        <RoutineList routines={plan.routines} />
      </Reveal>
      <Row>
        <Button label="Create my routine" primary="add" onPress={routes.createRoutine} />
      </Row>
      {hasStartOptions && <StartOptions />}
    </>
  );
}
