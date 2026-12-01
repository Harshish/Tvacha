import { useEffect, useState } from 'react';

import { appName } from '@/brand/identity';
import { Reveal } from '@/motion';
import { useNavigator } from '@/navigation/routes';
import { usePalette } from '@/theme';
import { Button, Card, ChapterTitle, Notice, Row } from '@/ui';

import { NameCard } from './components/NameCard';
import { ScheduleEditor } from './components/ScheduleEditor';
import { StepChain } from './components/StepChain';
import { routineGlyph } from './glyphs';
import { cancelReminders, scheduleReminders } from './reminders';
import { defaultSchedule } from './schedule';
import {
  deleteRoutine,
  loadRoutines,
  saveRoutine,
  type Routine,
  type Schedule,
  type Step,
} from './store';

// Create a routine, or edit or delete an existing one. Steps are edited as a chain, each with its timer;
// the days it's for and a reminder time sit above.
export function RoutineScreen({ id }: { id?: string }) {
  const t = usePalette();
  const { back, go, root } = useNavigator();
  const [name, setName] = useState('');
  const [steps, setSteps] = useState<Step[]>([]);
  // Routines made before schedules existed have none: any day, no reminder.
  const [schedule, setSchedule] = useState<Schedule>(() =>
    id ? { ...defaultSchedule(), days: [] } : defaultSchedule(),
  );
  // An existing routine's chain waits for its steps, so they rise in together.
  const [loaded, setLoaded] = useState(!id);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!id) return;
    loadRoutines().then(
      routines => {
        const routine = routines.find(item => item.id === id);
        if (routine) {
          setName(routine.name);
          setSteps(routine.steps);
          if (routine.schedule) setSchedule(routine.schedule);
        }
        setLoaded(true);
      },
      () => setLoaded(true),
    );
  }, [id]);

  const save = async () => {
    const routine: Routine = {
      id: id ?? String(Date.now()),
      name: name.trim(),
      steps: steps.map(step => ({ ...step, name: step.name.trim() })).filter(step => step.name),
      schedule,
    };
    try {
      await saveRoutine(routine);
    } catch {
      setError('Could not save the routine.');
      return;
    }
    const reminding = await scheduleReminders(routine).catch(() => false);
    if (reminding) back();
    else {
      setError(
        `Saved, but notifications are off for ${appName}, so no reminder will arrive. Turn them on in Settings, then save again.`,
      );
    }
  };
  const remove = async () => {
    if (!id) return;
    try {
      await deleteRoutine(id);
      void cancelReminders(id).catch(() => {});
      // Not back: that may be this routine's run screen.
      root();
    } catch {
      setError('Could not delete the routine.');
    }
  };

  return (
    <>
      <ChapterTitle
        title={id ? 'Edit routine' : 'New routine'}
        hindi="दिनचर्या"
        eyebrow="Daily practice"
        color={t.accent}
        sprig="aloe"
        detail={id ? undefined : 'Name it, pick its days, then add steps with their timers.'}
      />
      <Card>
        <NameCard
          name={name}
          glyph={routineGlyph({ name, schedule })}
          onChange={setName}
          suggest={!id}
        />
      </Card>
      <Reveal delay={60}>
        <Card>{loaded && <ScheduleEditor schedule={schedule} onChange={setSchedule} />}</Card>
      </Reveal>
      <Reveal delay={90}>
        <Card>{loaded && <StepChain steps={steps} onChange={setSteps} />}</Card>
      </Reveal>
      {!!error && <Notice>{error}</Notice>}
      <Row>
        <Button label="Save routine" primary="save" disabled={!name.trim()} onPress={save} />
        {!!id && (
          <Button label="Start routine" icon="play" onPress={() => go({ screen: 'run', id })} />
        )}
      </Row>
      {!!id && (
        <Row>
          <Button label="Delete routine" icon="trash" variant="ghost" onPress={remove} />
        </Row>
      )}
    </>
  );
}
