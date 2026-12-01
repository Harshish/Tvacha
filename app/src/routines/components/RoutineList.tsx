import { useNavigator } from '@/navigation/routes';
import { usePalette } from '@/theme';
import { Card, EmptyState, List } from '@/ui';

import type { Routine } from '../store';
import { RoutineRow, type RoutineCheck } from './RoutineRow';

// Routines as a grouped list; each opens to edit, or with `open`, as that says. With `check`, each can be ticked off
// for today. `empty` replaces the message shown when there are none.
export function RoutineList({
  routines,
  check,
  open,
  empty,
}: {
  routines: Routine[];
  check?: (routine: Routine) => RoutineCheck;
  open?: (routine: Routine) => void;
  empty?: { title: string; body: string };
}) {
  const t = usePalette();
  const { go } = useNavigator();
  if (routines.length === 0) {
    return (
      <Card>
        <EmptyState
          title={empty?.title ?? 'No routines yet'}
          color={empty ? t.sky : t.gold}
          companion={empty ? 'rest' : 'calm'}
          body={empty?.body ?? 'Name a routine, pick its days and add its steps.'}
        />
      </Card>
    );
  }
  return (
    <List>
      {routines.map(item => (
        <RoutineRow
          key={item.id}
          routine={item}
          check={check?.(item)}
          onPress={() => (open ? open(item) : go({ screen: 'routine', id: item.id }))}
          onStart={check ? undefined : () => go({ screen: 'run', id: item.id })}
        />
      ))}
    </List>
  );
}
