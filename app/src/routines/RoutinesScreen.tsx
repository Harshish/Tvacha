import { useEffect, useState } from 'react';

import { Reveal } from '@/motion';
import { useNavigator } from '@/navigation/routes';
import { usePalette } from '@/theme';
import { Button, ChapterTitle, Copy, Row } from '@/ui';

import { RoutineList } from './components/RoutineList';
import { loadRoutines, type Routine } from './store';

// Every routine, to edit or create.
export function RoutinesScreen() {
  const t = usePalette();
  const { go } = useNavigator();
  const [routines, setRoutines] = useState<Routine[]>();
  useEffect(() => {
    loadRoutines().then(setRoutines, () => setRoutines([]));
  }, []);
  return (
    <>
      <ChapterTitle
        title="Routines"
        hindi="दिनचर्या"
        eyebrow="Daily practice"
        color={t.accent}
        // An empty list brings its own Mor.
        pose={routines?.length === 0 ? undefined : 'plan'}
        detail="Morning to night: tap one to edit it, or play to begin."
      />
      <Reveal delay={80}>
        {routines ? <RoutineList routines={routines} /> : <Copy muted>Opening your routines…</Copy>}
      </Reveal>
      <Row>
        <Button label="New routine" primary="add" onPress={() => go({ screen: 'routine' })} />
      </Row>
    </>
  );
}
