import { useEffect, useState } from 'react';

import { useNavigator } from '@/navigation';
import { Button, Copy, Field, Heading, Row } from '@/ui';

import { deleteRoutine, loadRoutines, saveRoutine } from './store';

// Create a routine, or edit or delete an existing one. Steps are one per line.
export function RoutineScreen({ id }: { id?: string }) {
  const { back } = useNavigator();
  const [name, setName] = useState('');
  const [steps, setSteps] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!id) return;
    void loadRoutines().then(routines => {
      const routine = routines.find(item => item.id === id);
      if (!routine) return;
      setName(routine.name);
      setSteps(routine.steps.join('\n'));
    });
  }, [id]);

  const save = async () => {
    try {
      await saveRoutine({
        id: id ?? String(Date.now()),
        name: name.trim(),
        steps: steps
          .split('\n')
          .map(step => step.trim())
          .filter(Boolean),
      });
      back();
    } catch {
      setError('Could not save the routine.');
    }
  };
  const remove = async () => {
    if (!id) return;
    try {
      await deleteRoutine(id);
      back();
    } catch {
      setError('Could not delete the routine.');
    }
  };

  return (
    <>
      <Heading>{id ? 'Edit routine' : 'New routine'}</Heading>
      <Field label="Name" value={name} onChange={setName} placeholder="Morning glow" />
      <Field
        label="Steps, one per line"
        value={steps}
        onChange={setSteps}
        multiline
        placeholder={'Cleanse\nBesan & malai\nMoisturise'}
      />
      {!!error && <Copy>{error}</Copy>}
      <Row>
        <Button label="Save routine" primary disabled={!name.trim()} onPress={save} />
        {!!id && <Button label="Delete routine" onPress={remove} />}
      </Row>
    </>
  );
}
