import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { days, weekOrder } from '@/domain/calendar';
import { schedulePresets, validateRoutine } from '@/domain/routines';
import type { Routine } from '@/domain/types';
import { Button, Chip, Field, Label, Notice, Row, Toggle } from '@/ui';

const sameDays = (a: number[], b: number[]) =>
  a.length === b.length && b.every(day => a.includes(day));

// Name, days, time and reminder for a routine. `others` are the plan's other routines, for unique names.
// `save` gets the trimmed routine and whether the reminder was just turned on, so permission may be asked.
export function RoutineSettings({
  routine,
  others,
  saving,
  save,
}: {
  routine: Routine;
  others: Routine[];
  saving: boolean;
  save: (routine: Routine, askPermission: boolean) => void;
}) {
  const [draft, setDraft] = useState(routine);
  const [error, setError] = useState('');
  const update = (patch: Partial<Routine>) => setDraft(current => ({ ...current, ...patch }));
  const toggleDay = (day: number) =>
    update({
      days: draft.days.includes(day) ? draft.days.filter(d => d !== day) : [...draft.days, day],
    });

  function submit() {
    const result = validateRoutine(draft, others);
    if (result.error !== undefined) {
      setError(result.error);
      return;
    }
    setError('');
    save(result.routine, draft.reminder && !routine.reminder);
  }

  return (
    <>
      <Field
        label="Routine name"
        icon="routines"
        placeholder="Evening care"
        value={draft.name}
        onChange={name => update({ name })}
      />
      <Label>Days</Label>
      <Row>
        {Object.entries(schedulePresets).map(([label, preset]) => (
          <Chip
            key={label}
            label={label}
            selected={sameDays(draft.days, preset)}
            onPress={() => update({ days: preset })}
          />
        ))}
      </Row>
      <View style={s.days}>
        {weekOrder.map(day => (
          <Chip
            key={day}
            round
            label={days[day]}
            selected={draft.days.includes(day)}
            onPress={() => toggleDay(day)}
          />
        ))}
      </View>
      <Field
        label="Routine time (HH:MM)"
        icon="clock"
        value={draft.time}
        maxLength={5}
        onChange={time => update({ time })}
      />
      {Platform.OS === 'web' ? (
        <Notice tone="info">Phone reminders are not available in the browser.</Notice>
      ) : (
        <Toggle
          label="Routine reminder"
          hint="Notifies you at the routine time"
          value={draft.reminder}
          onChange={reminder => update({ reminder })}
        />
      )}
      {error !== '' && <Notice>{error}</Notice>}
      <Button primary="save" label="Save routine" block disabled={saving} onPress={submit} />
    </>
  );
}

const s = StyleSheet.create({
  days: { flexDirection: 'row', gap: 6 },
});
