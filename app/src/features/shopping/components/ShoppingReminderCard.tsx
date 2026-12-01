import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { addDays, dateKey, timeKey } from '@/domain/calendar';
import { parseReminder, upcomingReminder } from '@/domain/shopping';
import { Button, Card, Copy, Field, Label, Notice, Row } from '@/ui';

const defaultTime = '10:00';

// Set, change or turn off the one-off shopping reminder. `setReminder` calls `done` once saved.
export function ShoppingReminderCard({
  reminder,
  now,
  saving,
  setReminder,
}: {
  reminder?: number;
  now: Date;
  saving: boolean;
  setReminder: (date: number | undefined, done: () => void) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [error, setError] = useState('');
  const scheduled = upcomingReminder(reminder, now);

  function edit() {
    setDay(dateKey(scheduled ?? addDays(now, 1)));
    setTime(scheduled ? timeKey(scheduled) : defaultTime);
    setEditing(true);
  }
  function stopEditing() {
    setEditing(false);
    setError('');
  }
  function save() {
    const date = parseReminder(day, time);
    if (date === undefined) {
      setError('Enter a valid future date and time.');
      return;
    }
    setReminder(date, stopEditing);
  }

  return (
    <Card>
      <Label icon="bell">Shopping reminder</Label>
      <Copy>
        {scheduled
          ? `Shopping reminder: ${dateKey(scheduled)} · ${timeKey(scheduled)}`
          : 'No upcoming shopping reminder'}
      </Copy>
      {editing ? (
        <>
          <View style={s.fields}>
            <View style={{ flex: 1, minWidth: 160 }}>
              <Field
                label="Shopping date (YYYY-MM-DD)"
                icon="calendar"
                value={day}
                onChange={setDay}
                maxLength={10}
              />
            </View>
            <View style={{ flex: 1, minWidth: 120 }}>
              <Field
                label="Shopping time (HH:MM)"
                icon="clock"
                value={time}
                onChange={setTime}
                maxLength={5}
              />
            </View>
          </View>
          {!!error && <Notice>{error}</Notice>}
          <Row>
            <Button
              label="Save shopping reminder"
              icon="check"
              variant="solid"
              disabled={saving}
              onPress={save}
            />
            <Button label="Cancel" variant="ghost" disabled={saving} onPress={stopEditing} />
          </Row>
        </>
      ) : (
        <Row>
          <Button
            label={scheduled ? 'Change shopping reminder' : 'Set shopping reminder'}
            icon="bell"
            disabled={saving}
            onPress={edit}
          />
          {scheduled && (
            <Button
              label="Turn off shopping reminder"
              variant="ghost"
              disabled={saving}
              onPress={() => setReminder(undefined, () => {})}
            />
          )}
        </Row>
      )}
    </Card>
  );
}

const s = StyleSheet.create({
  fields: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 },
});
