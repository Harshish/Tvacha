import { useEffect, useState } from 'react';

import { useNavigator } from '@/navigation';
import { Button, Card, Copy, Heading, ListRow, Row } from '@/ui';

import { loadRoutines, type Routine } from './store';

export function RoutinesScreen() {
  const { go } = useNavigator();
  const [routines, setRoutines] = useState<Routine[]>();
  useEffect(() => {
    loadRoutines().then(setRoutines, () => setRoutines([]));
  }, []);
  return (
    <>
      <Heading>Routines</Heading>
      {!routines ? (
        <Copy muted>Loading…</Copy>
      ) : routines.length === 0 ? (
        <Copy muted>No routines yet.</Copy>
      ) : (
        <Card>
          {routines.map(routine => (
            <ListRow
              key={routine.id}
              title={routine.name}
              detail={`${routine.steps.length} ${routine.steps.length === 1 ? 'step' : 'steps'}`}
              onPress={() => go({ screen: 'routine', id: routine.id })}
            />
          ))}
        </Card>
      )}
      <Row>
        <Button label="New routine" primary onPress={() => go({ screen: 'routine' })} />
      </Row>
    </>
  );
}
