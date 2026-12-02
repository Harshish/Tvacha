/// <reference types="jest" />
import storage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import App from '@/App';
import { storagePrefix } from '@/brand/identity';
import { fetchRecipes } from '@/recipes/api';
import type { LibraryRecipe } from '@/recipes/library';
import { scheduleReminders, scheduleStepAlarm } from '@/routines/reminders';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/recipes/api', () => ({ fetchRecipes: jest.fn() }));
jest.mock('@/routines/alarm', () => {
  const alarm = { ring: jest.fn(), stop: jest.fn() };
  return { alarm, useAlarm: () => alarm };
});
jest.mock('@/routines/reminders', () => ({
  setUpNotifications: jest.fn(),
  useOpenFromNotification: jest.fn(),
  scheduleReminders: jest.fn(async () => true),
  cancelReminders: jest.fn(async () => {}),
  scheduleStepAlarm: jest.fn(async () => {}),
  cancelStepAlarm: jest.fn(async () => {}),
  askForAlerts: jest.fn(async () => {}),
}));
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

const recipe: LibraryRecipe = {
  id: 'besan-malai',
  name: 'Besan & malai',
  summary: 'Chickpea flour softened with fresh cream.',
  goal: 'dry-feel',
  timeOfDay: 'either',
  method: ['Stir the cream into the flour.', 'Rinse and pat dry.'],
  leaveOnMinutes: 10,
  ingredients: [
    {
      id: 'chickpea-flour',
      name: 'Chickpea flour',
      color: '#ebcb7e',
      speck: true,
      amount: 1,
      unit: 'tbsp',
    },
  ],
};

const { alarm } = jest.requireMock<{ alarm: { ring: jest.Mock; stop: jest.Mock } }>(
  '@/routines/alarm',
);

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const openTab = (name: string) => fireEvent.press(screen.getByRole('tab', { name }));

beforeEach(async () => {
  await storage.clear();
  jest.clearAllMocks();
  jest.mocked(fetchRecipes).mockResolvedValue([recipe]);
});

test('the empty home has one invitation to begin, without a duplicate empty routines panel', async () => {
  render(<App />);
  expect(await screen.findByText('Begin your ritual')).toBeOnTheScreen();
  expect(screen.queryByText('No routines yet')).toBeNull();
  openTab('Routines');
  expect(await screen.findByText('No routines yet')).toBeOnTheScreen();
});

test('appearance stays available across sections and remembers the selected theme', async () => {
  render(<App />);
  press('Appearance');
  press('Dark theme');
  expect(screen.getByRole('button', { name: 'Dark theme', selected: true })).toBeOnTheScreen();
  press('Close appearance');
  openTab('Routines');
  press('Appearance');
  expect(screen.getByRole('button', { name: 'Dark theme', selected: true })).toBeOnTheScreen();
  expect(await storage.getItem(`${storagePrefix}.appearance`)).toBe('Dark');
});

test('browses recipes from the server', async () => {
  render(<App />);
  openTab('Recipes');
  expect(await screen.findByRole('button', { name: 'Less dry feel' })).toBeOnTheScreen();
  press('Mix of the day: Besan & malai');
  expect(await screen.findByText('Stir the cream into the flour.')).toBeOnTheScreen();
  expect(screen.getByLabelText('Leave on: 10 min')).toBeOnTheScreen();
  expect(screen.getByLabelText('Best: Any time')).toBeOnTheScreen();
  press('Back');
  expect(
    await screen.findByRole('button', { name: 'Mix of the day: Besan & malai' }),
  ).toBeOnTheScreen();
});

test('offers a retry when recipes fail to load', async () => {
  jest.mocked(fetchRecipes).mockRejectedValue(new Error('offline'));
  render(<App />);
  openTab('Recipes');
  const retry = await screen.findByRole('button', { name: 'Try again' });
  jest.mocked(fetchRecipes).mockResolvedValue([recipe]);
  fireEvent.press(retry);
  expect(
    await screen.findByRole('button', { name: 'Mix of the day: Besan & malai' }),
  ).toBeOnTheScreen();
});

test('creates, edits and deletes a routine', async () => {
  render(<App />);
  fireEvent.press(await screen.findByRole('button', { name: 'Create my routine' }));
  fireEvent.changeText(screen.getByLabelText('Name'), 'Morning');
  const field = screen.getByLabelText('New step');
  fireEvent.changeText(field, 'Cleanse');
  fireEvent(field, 'submitEditing');
  fireEvent.changeText(field, 'Moisturise');
  fireEvent(field, 'submitEditing');
  expect(screen.getByLabelText('2 steps, 4 minutes in all')).toBeOnTheScreen();

  // Insert between the two, then a suggestion at the end.
  press('Insert a step after Cleanse');
  fireEvent.changeText(screen.getByLabelText('Step 2 name'), 'Tone');
  press('More time for Tone');
  fireEvent(screen.getByLabelText('Add Sunscreen'), 'accessibilityAction', {
    nativeEvent: { actionName: 'activate' },
  });
  expect(screen.getByLabelText('4 steps, 8 minutes in all')).toBeOnTheScreen();
  expect(screen.getByLabelText('Step 3 name')).toHaveDisplayValue('Moisturise');

  // Reorder from the screen reader's actions, remove and undo.
  fireEvent(screen.getByLabelText('Step 4: Sunscreen'), 'accessibilityAction', {
    nativeEvent: { actionName: 'moveUp' },
  });
  expect(screen.getByLabelText('Step 3 name')).toHaveDisplayValue('Sunscreen');
  press('Remove Tone');
  press('Undo removing Tone');
  expect(screen.getByLabelText('Step 2 name')).toHaveDisplayValue('Tone');
  // Fridays only, at 7:30.
  for (const day of ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Saturday', 'Sunday']) {
    fireEvent.press(screen.getByRole('checkbox', { name: day }));
  }
  for (const minute of ['00', '05', '10', '15', '20', '25']) {
    press(`5 minutes later than 7:${minute} AM`);
  }
  expect(screen.getByLabelText('Reminder time 7:30 AM')).toBeOnTheScreen();
  press('Save routine');
  await screen.findByRole('button', { name: 'Create my routine' });
  expect(scheduleReminders).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'Morning', schedule: { days: [5], hour: 7, minute: 30 } }),
  );

  openTab('Routines');
  fireEvent.press(await screen.findByRole('button', { name: 'Morning' }));
  expect(await screen.findByDisplayValue('Sunscreen')).toBeOnTheScreen();
  expect(screen.getByRole('checkbox', { name: 'Friday' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Monday' })).not.toBeChecked();
  expect(screen.getByLabelText('4 steps, 8 minutes in all')).toBeOnTheScreen();
  press('Delete routine');
  expect(await screen.findByText('No routines yet')).toBeOnTheScreen();
});

test('ticking off every routine fills the energy bar and celebrates', async () => {
  await storage.setItem(
    `${storagePrefix}.routines.v1`,
    JSON.stringify([{ id: '1', name: 'Morning', steps: ['Cleanse', 'Moisturise'] }]),
  );
  render(<App />);
  const tick = await screen.findByRole('checkbox', { name: 'Done: Morning' });
  expect(screen.getByText('1 routine left for today!')).toBeOnTheScreen();
  expect(screen.getByRole('progressbar', { name: "Today's energy" })).toHaveAccessibilityValue({
    now: 0,
    max: 10,
  });
  fireEvent.press(tick);
  expect(await screen.findByRole('header', { name: 'Woohoo!' })).toBeOnTheScreen();
  expect(screen.getByText('+10 energy today')).toBeOnTheScreen();
  press('Keep going');
  expect(screen.getByText('All done for today!')).toBeOnTheScreen();
  expect(screen.getByRole('checkbox', { name: 'Done: Morning' })).toBeChecked();
  const saved = JSON.parse((await storage.getItem(`${storagePrefix}.done.v1`)) ?? '{}');
  expect(Object.values(saved)).toEqual([['1']]);
});

test('runs a routine: timers start on their own, ring at the end, and it can finish any time', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 8, 0) });
  const routine = {
    id: '1',
    name: 'Morning',
    steps: [
      { id: 'a', name: 'Cleanse', minutes: 1 },
      { id: 'b', name: 'Face pack', minutes: 15 },
      { id: 'c', name: 'Moisturise', minutes: 1 },
    ],
  };
  await storage.setItem(`${storagePrefix}.routines.v1`, JSON.stringify([routine]));
  render(<App />);
  fireEvent.press(await screen.findByRole('button', { name: 'Morning' }));

  expect(await screen.findByLabelText('1 minute left')).toBeOnTheScreen();
  expect(scheduleStepAlarm).toHaveBeenLastCalledWith(expect.anything(), 'Cleanse', 60);
  press('Pause');
  act(() => jest.advanceTimersByTime(30_000));
  expect(screen.getByLabelText('1 minute left')).toBeOnTheScreen();
  press('Resume');
  act(() => jest.advanceTimersByTime(30_000));
  expect(screen.getByLabelText('30 seconds left')).toBeOnTheScreen();
  act(() => jest.advanceTimersByTime(31_000));
  expect(screen.getByText("Time's up")).toBeOnTheScreen();
  expect(alarm.ring).toHaveBeenCalledTimes(1);
  press('Silence alarm');
  expect(alarm.stop).toHaveBeenCalled();

  // The next step's timer starts by itself; the routine can end before it does.
  press('Next step');
  expect(screen.getByLabelText('15 minutes left')).toBeOnTheScreen();
  expect(screen.getByLabelText('Step 1: Cleanse, 1 min, done')).toBeOnTheScreen();
  press('Mark routine complete');
  expect(await screen.findByText('Routine complete')).toBeOnTheScreen();
  const saved = JSON.parse((await storage.getItem(`${storagePrefix}.done.v1`)) ?? '{}');
  expect(saved['2026-12-01']).toEqual(['1']);
  press('Done');
  expect(await screen.findByRole('checkbox', { name: 'Done: Morning' })).toBeChecked();
  jest.useRealTimers();
});

test('Today shows only the routines due that day', async () => {
  jest.useFakeTimers({
    now: new Date(2026, 11, 1, 8, 0),
    doNotFake: ['setTimeout', 'setInterval', 'setImmediate', 'nextTick', 'queueMicrotask'],
  });
  // 1 December 2026 is a Tuesday.
  await storage.setItem(
    `${storagePrefix}.routines.v1`,
    JSON.stringify([
      { id: '1', name: 'Weekend mask', steps: [], schedule: { days: [0, 6], hour: 9, minute: 0 } },
      { id: '2', name: 'Tuesday glow', steps: [], schedule: { days: [2], hour: 9, minute: 0 } },
    ]),
  );
  render(<App />);
  expect(await screen.findByRole('button', { name: 'Tuesday glow' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Weekend mask' })).toBeNull();
  jest.useRealTimers();
});
