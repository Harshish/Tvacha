import { View } from 'react-native';

import { addRoutine, blankRoutine } from '@/domain/routines';
import { usePlan } from '@/state/PlanContext';
import { Card, Copy, Eyebrow, Heading } from '@/ui';

import { RoutineSettings } from './RoutineSettings';

// A new routine's settings. Once saved, the editor shows its graph.
export function CreateRoutine({ id }: { id: number }) {
  const { plan, saving, commit } = usePlan();
  return (
    <>
      <View style={{ gap: 8 }}>
        <Eyebrow label="Routine" />
        <Heading size="xl">Create my routine</Heading>
      </View>
      <Copy muted>Name it and choose when it happens. Then add steps from the Start node.</Copy>
      <Card>
        <RoutineSettings
          routine={blankRoutine(id)}
          others={plan.routines}
          saving={saving}
          save={(routine, ask) =>
            commit(addRoutine(plan, routine), {
              reminders: ask ? 'enable' : 'refresh',
              toast: 'Routine created',
            })
          }
        />
      </Card>
    </>
  );
}
