import { StyleSheet, View } from 'react-native';

import { dateKey } from '@/domain/calendar';
import { nextOccurrence, occurrenceFor, recordOccurrence } from '@/domain/history';
import { findRoutine, resolveSteps } from '@/domain/plan';
import { isScheduledOn, scheduleLabel } from '@/domain/routines';
import type { OccurrenceStatus, Routine } from '@/domain/types';
import { Reveal } from '@/motion';
import type { RouteOf } from '@/navigation/routes';
import { useRoutes } from '@/navigation/useRoutes';
import { useRecipeLookup } from '@/state/CatalogContext';
import { useNow } from '@/state/clock';
import { usePlan } from '@/state/PlanContext';
import {
  Button,
  Card,
  Copy,
  Eyebrow,
  Heading,
  Label,
  Meta,
  Notice,
  Pill,
  Row,
  SectionTitle,
} from '@/ui';

import { RoutineSteps } from './components/RoutineSteps';
import { statusTone } from './statusTone';

// A routine to follow: when it is next due, today's record or the buttons to make one, and its steps.
export function RoutineScreen({ route }: { route: RouteOf<'routine'> }) {
  const { plan, saving, commit } = usePlan();
  const { now, setNow } = useNow();
  const recipeFor = useRecipeLookup();
  const routes = useRoutes();
  const routine = findRoutine(plan, route.id);
  if (!routine) return <Notice>This routine is no longer available.</Notice>;

  const steps = resolveSteps(plan, routine, recipeFor);
  const recorded = occurrenceFor(plan, routine.id, dateKey(now));
  const next = nextOccurrence(plan, routine, now);
  const due = !recorded && routine.steps.length > 0 && isScheduledOn(routine, now);

  // The clock is read again when recording, so a routine left open past midnight records the right day.
  function record(item: Routine, status: OccurrenceStatus) {
    const current = new Date();
    const result = recordOccurrence(
      plan,
      item,
      status,
      current,
      resolveSteps(plan, item, recipeFor),
    );
    if (!result) {
      setNow(current);
      return;
    }
    commit(result.plan, {
      occurrence: result.occurrence,
      toast: status === 'Completed' ? 'Marked complete for today' : 'Skipped for today',
      done: () => setNow(current),
    });
  }

  return (
    <>
      <View style={{ gap: 10 }}>
        <Eyebrow label="Routine" />
        <Reveal delay={50}>
          <Heading size="xl">{routine.name}</Heading>
        </Reveal>
        <Row>
          <Meta icon="calendar">{scheduleLabel(routine)}</Meta>
          {routine.reminder && <Pill tone="planned" icon="bell" label="Reminder on" />}
        </Row>
        {next && (
          <Meta icon="clock">
            Next occurrence: {dateKey(next)} · {routine.time}
          </Meta>
        )}
      </View>
      {recorded && (
        <Card style={s.recorded}>
          <Pill
            tone={statusTone[recorded.status][0]}
            icon={statusTone[recorded.status][1]}
            label="Today"
          />
          <View style={{ flex: 1, minWidth: 140 }}>
            <Copy>{recorded.status} today</Copy>
          </View>
          <Button
            label="View today's record"
            variant="accent"
            onPress={() => routes.openOccurrence(routine.id, recorded.date)}
          />
        </Card>
      )}
      {due && (
        <Card style={{ gap: 12 }}>
          <Label icon="today">Due today</Label>
          <Row>
            <Button
              label="Complete today"
              icon="check"
              variant="solid"
              disabled={saving}
              onPress={() => record(routine, 'Completed')}
            />
            <Button
              label="Skip today"
              icon="skip"
              disabled={saving}
              onPress={() => record(routine, 'Skipped')}
            />
          </Row>
        </Card>
      )}
      <SectionTitle
        label={`${routine.steps.length} ${routine.steps.length === 1 ? 'step' : 'steps'}`}
        title="Sequence"
      />
      {routine.steps.length === 0 && <Copy muted>No steps yet. Edit the routine to add one.</Copy>}
      <RoutineSteps
        timers
        steps={steps}
        pick={routes.pickIngredients}
        copy={stepId => routes.copyReviewedRecipe(routine.id, stepId)}
      />
      <Row>
        <Button
          label="Edit routine"
          icon="edit"
          disabled={saving}
          onPress={() => routes.editRoutine(routine.id)}
        />
      </Row>
    </>
  );
}

const s = StyleSheet.create({
  recorded: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
});
