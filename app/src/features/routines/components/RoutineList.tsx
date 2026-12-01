import { dateKey } from '@/domain/calendar';
import { occurrenceFor } from '@/domain/history';
import { dayLabel } from '@/domain/routines';
import type { Routine } from '@/domain/types';
import { useRoutes } from '@/navigation/useRoutes';
import { useNow } from '@/state/clock';
import { usePlan } from '@/state/PlanContext';
import { usePalette } from '@/theme';
import { Card, EmptyState, List } from '@/ui';

import { RoutineRow } from './RoutineRow';

// Routines as a grouped list. `today` shows each one's status today and opens it to follow; otherwise it opens the
// routine to edit.
export function RoutineList({ routines, today }: { routines: Routine[]; today?: boolean }) {
  const t = usePalette();
  const { plan } = usePlan();
  const { now } = useNow();
  const routes = useRoutes();
  if (routines.length === 0) {
    return (
      <Card>
        {today ? (
          <EmptyState
            title="Nothing scheduled today"
            body="Routines scheduled for this weekday appear here."
          />
        ) : (
          <EmptyState
            title="No routines yet"
            color={t.accent}
            body="Add steps, pick days and a time, and Tvacha records each day."
          />
        )}
      </Card>
    );
  }
  return (
    <List>
      {routines.map(item => (
        <RoutineRow
          key={item.id}
          routine={item}
          schedule={dayLabel(item)}
          status={
            today ? (occurrenceFor(plan, item.id, dateKey(now))?.status ?? 'Planned') : undefined
          }
          onPress={() => (today ? routes.followRoutine(item.id) : routes.editRoutine(item.id))}
        />
      ))}
    </List>
  );
}
