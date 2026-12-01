import { useEffect, useState } from 'react';

import { useNavigator } from '@/navigation';
import { loadRoutines } from '@/routines/store';
import { Button, Card, Copy, Heading, Row } from '@/ui';

const greeting = (hour: number) =>
  hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

export function HomeScreen() {
  const { openTab } = useNavigator();
  const [count, setCount] = useState<number>();
  useEffect(() => {
    loadRoutines().then(
      routines => setCount(routines.length),
      () => setCount(0),
    );
  }, []);
  return (
    <>
      <Heading>{greeting(new Date().getHours())}</Heading>
      <Card>
        <Heading size="md">Your routines</Heading>
        <Copy muted>
          {count === undefined
            ? 'Loading…'
            : count === 0
              ? 'No routines yet.'
              : `${count} ${count === 1 ? 'routine' : 'routines'}`}
        </Copy>
        <Row>
          <Button label="Open routines" primary onPress={() => openTab('routines')} />
        </Row>
      </Card>
      <Card>
        <Heading size="md">Recipes</Heading>
        <Copy muted>Fresh preparations from the kitchen.</Copy>
        <Row>
          <Button label="Browse recipes" onPress={() => openTab('recipes')} />
        </Row>
      </Card>
    </>
  );
}
