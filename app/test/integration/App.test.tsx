/// <reference types="jest" />
import storage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, Dimensions, useColorScheme } from 'react-native';

import App from '@/App';
import * as reviewedContent from '@/content/reviewedContent';
import { colors, dark, light } from '@/theme';

import { fixtureStarter } from '../fixtures/reviewedStarter';
import {
  allowPhoneNotifications,
  resetPhoneNotifications,
  tapPromptAt,
} from '../mocks/expoNotifications';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const mockPlay = jest.fn();
jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(async () => {}),
  useAudioPlayer: () => ({
    isLoaded: true,
    play: mockPlay,
    pause: () => {},
    seekTo: async () => {},
  }),
}));
jest.mock('expo-notifications', () => require('../mocks/expoNotifications'));
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const navigate = (name: string) => fireEvent.press(screen.getByRole('tab', { name }));
const fill = (name: string, value: string) =>
  fireEvent.changeText(screen.getByLabelText(name), value);
const today = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
const node = (position: number, name: string) =>
  screen.getByRole('button', { name: `Step ${position}: ${name}` });

// Adds a fresh step at the end of the open routine graph.
async function addStep(name: string, details: () => void = () => {}) {
  fireEvent.press(await screen.findByRole('button', { name: 'Add step' }));
  fill('Step name', name);
  details();
  press('Save step');
  await closed('Save step');
}
// Waits for a sheet to close without printing the whole tree on every retry.
const closed = (button: string) =>
  waitFor(() => {
    if (screen.queryByRole('button', { name: button })) throw new Error(`${button} still open`);
  });

jest.mock('@/content/reviewedContent', () => ({ __esModule: true, reviewedStarter: null }));

// The knowledge server's answer to GET /library (knowledge/, `pnpm serve`).
process.env.EXPO_PUBLIC_KNOWLEDGE_URL = 'http://knowledge.test';
const library = require('../fixtures/library.json');
const serveLibrary = () =>
  jest.fn(async (_url: string) => ({ ok: true, status: 200, json: async () => library }));
let fetchLibrary = serveLibrary();
beforeEach(async () => {
  resetPhoneNotifications();
  await storage.clear();
  fetchLibrary = serveLibrary();
  globalThis.fetch = fetchLibrary as unknown as typeof fetch;
});
afterEach(() => {
  jest.mocked(useColorScheme).mockReturnValue('light');
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it('starts with personal planning and retains a scheduled routine after notification denial and relaunch', async () => {
  const app = render(<App />);
  await screen.findByRole('button', { name: 'Create my routine' });
  expect(screen.queryByText('Start from a reviewed routine')).toBeNull();
  press('Create my routine');
  fill('Routine name', 'Sunday evening');
  press(today);
  fireEvent(screen.getByRole('switch', { name: 'Routine reminder' }), 'valueChange', true);
  press('Save routine');
  await addStep('Rinse');
  expect(screen.getByRole('button', { name: 'Start: Sunday evening' })).toBeTruthy();
  await screen.findByText('Notifications are off in phone settings. Your schedule still works.');
  navigate('Today');
  press('Sunday evening');
  expect(screen.getByText('1. Rinse')).toBeTruthy();

  app.unmount();
  render(<App />);
  await screen.findByRole('button', { name: 'Sunday evening' });
  press('Sunday evening');
  expect(screen.getByText('1. Rinse')).toBeTruthy();
});

it('keeps native brand colors in sync with the local reference', () => {
  const source = require('../../../refs/tokens.json').color;
  for (const [name, value] of Object.entries(colors)) expect(value).toBe(source[name].$value);
});

it.each([
  ['light', light],
  ['dark', dark],
] as const)(
  'uses the %s palette and collapses navigation after selection',
  async (scheme, palette) => {
    jest.mocked(useColorScheme).mockReturnValue(scheme);
    render(<App />);
    const title = await screen.findByText(/The daily/);
    expect(title).toHaveStyle({ color: palette.ink });
    // Phones get a bottom tab bar, not a web menu.
    expect(screen.queryByRole('button', { name: 'Navigation menu' })).toBeNull();
    expect(screen.getByRole('tab', { name: 'Today', selected: true })).toBeTruthy();
    navigate('History');
    expect(screen.getByRole('header', { name: 'History' })).toHaveStyle({ color: palette.ink });
    expect(screen.getByRole('tab', { name: 'History', selected: true })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Today', selected: false })).toBeTruthy();
  },
);

it('keeps titles and navigation available without entrance animations under reduced motion', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const timing = jest.spyOn(Animated, 'timing');
  render(<App />);
  await screen.findByRole('header', { name: 'The daily ritual.' });
  navigate('Recipes');
  expect(screen.getByRole('header', { name: 'Recipes' })).toBeTruthy();
  expect(timing).not.toHaveBeenCalled();
});

it('lifts the brand splash once the plan opens, without movement under reduced motion', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const timing = jest.spyOn(Animated, 'timing');
  render(<App />);
  await screen.findByRole('header', { name: 'The daily ritual.' });
  // Splash and masthead both carry the logo until the splash leaves.
  await act(() => new Promise<void>(resolve => setTimeout(resolve, 100)));
  expect(screen.getAllByRole('image', { name: 'Tvacha' })).toHaveLength(1);
  expect(timing).not.toHaveBeenCalled();
});

it('plays the splash intro and fades it out when motion is allowed', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  render(<App />);
  await screen.findByRole('header', { name: 'The daily ritual.' });
  expect(screen.getAllByRole('image', { name: 'Tvacha' })).toHaveLength(2);
  // Intro (~1.26 s), then the 280 ms fade. Separate acts so React flushes the intro's end before the fade timer starts.
  const wait = (ms: number) => act(() => new Promise<void>(resolve => setTimeout(resolve, ms)));
  await wait(1500);
  expect(screen.getAllByRole('image', { name: 'Tvacha' })).toHaveLength(2);
  await wait(500);
  expect(screen.getAllByRole('image', { name: 'Tvacha' })).toHaveLength(1);
});

it('navigates wide windows with inline section links and keeps appearance in a popover, without a menu drawer', async () => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 1280, height: 800, scale: 2, fontScale: 1 });
  render(<App />);
  await screen.findByRole('link', { name: 'Today section', selected: true });
  expect(screen.queryByRole('button', { name: 'Navigation menu' })).toBeNull();
  expect(screen.queryByRole('tablist')).toBeNull();
  fireEvent.press(screen.getByRole('link', { name: 'Recipes section' }));
  expect(screen.getByRole('header', { name: 'Recipes' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Recipes section', selected: true })).toBeTruthy();
  press('Appearance');
  press('Dark theme');
  press('Close appearance');
  expect(screen.getByRole('header', { name: 'Recipes' })).toHaveStyle({ color: dark.ink });
});

it('keeps journal sounds opt-in, restores the choice silently and mutes future saves', async () => {
  mockPlay.mockClear();
  const app = render(<App />);
  await screen.findByRole('tab', { name: 'Today' });
  navigate('Recipes');
  press('Appearance');
  expect(mockPlay).not.toHaveBeenCalled();
  fireEvent(screen.getByRole('switch', { name: 'Journal sounds' }), 'valueChange', true);
  await waitFor(() => expect(mockPlay).toHaveBeenCalledTimes(1));
  app.unmount();
  render(<App />);
  await screen.findByRole('tab', { name: 'Today' });
  expect(mockPlay).toHaveBeenCalledTimes(1);
  navigate('Shopping');
  await waitFor(() => expect(mockPlay).toHaveBeenCalledTimes(2));
  press('Appearance');
  fireEvent(screen.getByRole('switch', { name: 'Journal sounds' }), 'valueChange', false);
  press('Close appearance');
  fill('Shopping item', 'Towel');
  press('Add item');
  await screen.findByRole('checkbox', { name: 'Towel' });
  expect(await storage.getItem('tvacha.journalSounds')).toBe('off');
  expect(mockPlay).toHaveBeenCalledTimes(2);
});

it('remembers a manual theme and can return to the system appearance', async () => {
  jest.mocked(useColorScheme).mockReturnValue('dark');
  const app = render(<App />);
  await screen.findByRole('tab', { name: 'Today' });
  press('Appearance');
  press('Light theme');
  press('Close appearance');
  expect(screen.getByText('The daily ritual.')).toHaveStyle({ color: light.ink });
  app.unmount();
  render(<App />);
  await waitFor(() =>
    expect(screen.getByText('The daily ritual.')).toHaveStyle({ color: light.ink }),
  );
  press('Appearance');
  press('System theme');
  press('Close appearance');
  expect(screen.getByText('The daily ritual.')).toHaveStyle({ color: dark.ink });
});

it('hides the tab bar in editors so a draft cannot be left by accident', async () => {
  render(<App />);
  await screen.findByRole('tab', { name: 'Today' });
  navigate('Recipes');
  press('Create personal recipe');
  fill('Recipe name', 'Evening notes');
  expect(screen.queryByRole('tablist')).toBeNull();
  expect(screen.queryByRole('tab', { name: 'History' })).toBeNull();
  expect(screen.getByDisplayValue('Evening notes')).toBeTruthy();
  press('Back');
  expect(screen.getByRole('tab', { name: 'Recipes', selected: true })).toBeTruthy();
});

it('returns a tab to its root when it is tapped again', async () => {
  render(<App />);
  await screen.findByRole('tab', { name: 'Today' });
  navigate('Recipes');
  press('Create personal recipe');
  fill('Recipe name', 'Tap test');
  press('Save recipe');
  // Saving returns to the list; open the recipe to get a pushed detail screen.
  await screen.findByRole('button', { name: 'Tap test' });
  press('Tap test');
  expect(screen.getByRole('button', { name: 'Back' })).toBeTruthy();
  navigate('Recipes');
  expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
  expect(screen.getByRole('header', { name: 'Recipes' })).toBeTruthy();
});

it('opens notebook shortcuts and counts only unchecked shopping items', async () => {
  render(<App />);
  await screen.findByRole('button', { name: 'Shopping list' });
  press('Shopping list');
  fill('Shopping item', 'Towel');
  press('Add item');
  await screen.findByRole('checkbox', { name: 'Towel' });
  navigate('Today');
  expect(screen.getByText('1 left to pick up')).toBeTruthy();
  press('Shopping list');
  fireEvent.press(screen.getByRole('checkbox', { name: 'Towel' }));
  await screen.findByRole('checkbox', { name: 'Towel', checked: true });
  navigate('Today');
  expect(screen.getByText('0 left to pick up')).toBeTruthy();
  press('Recipe box');
  expect(screen.getByRole('button', { name: 'Create personal recipe' })).toBeTruthy();
});

it('applies schedule presets and saves individual overrides', async () => {
  render(<App />);
  await screen.findByRole('button', { name: 'Create my routine' });
  press('Create my routine');
  fill('Routine name', 'Morning');
  press('Every day');
  expect(screen.getByRole('button', { name: 'Sun', selected: true })).toBeTruthy();
  press('Unscheduled');
  expect(screen.getByRole('button', { name: 'Mon', selected: false })).toBeTruthy();
  press('Weekdays');
  expect(screen.getByRole('button', { name: 'Sat', selected: false })).toBeTruthy();
  press('Wed');
  expect(screen.getByRole('button', { name: 'Weekdays', selected: false })).toBeTruthy();
  press('Save routine');
  await screen.findByText('Mon, Tue, Thu, Fri · 20:00');
  press('Start: Morning');
  expect(screen.getByRole('button', { name: 'Wed', selected: false })).toBeTruthy();
  fill('Routine name', ' morning ');
  press('Close');
  expect(screen.getByRole('button', { name: 'Start: Morning' })).toBeTruthy();
  navigate('Routines');
  press('Create my routine');
  fill('Routine name', 'MORNING');
  press('Save routine');
  expect(screen.getByText('A routine named “MORNING” already exists.')).toBeTruthy();
});

async function createRecipe() {
  navigate('Recipes');
  press('Create personal recipe');
  fill('Recipe name', 'Family recipe');
  press('Add ingredient');
  fill('Ingredient 1 name', 'Ingredient A');
  fill('Ingredient 1 amount', 'one spoon');
  press('Add ingredient');
  fill('Ingredient 2 name', 'Ingredient B');
  fill('Instructions', 'Mix gently.');
  press('Save recipe');
  await screen.findByRole('button', { name: 'Family recipe' });
}

it('adds the next step when a node is pulled down and released, but not after backing off or cancelling', async () => {
  render(<App />);
  fireEvent.press(await screen.findByRole('button', { name: 'Create my routine' }));
  fill('Routine name', 'Evening notes');
  press('Save routine');
  await addStep('First');
  const pull = (target: ReturnType<typeof node>, event: string, dy: number) =>
    fireEvent(target, event, { nativeEvent: { touches: [{}], pageX: 80, pageY: 200 + dy } });
  const first = node(1, 'First');
  pull(first, 'touchStart', 0);
  pull(first, 'touchMove', 60);
  expect(screen.getByText('Release to add', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.queryByLabelText('Step name')).toBeNull();
  pull(first, 'touchMove', 16);
  pull(first, 'touchEnd', 16);
  expect(screen.queryByLabelText('Step name')).toBeNull();
  pull(first, 'touchStart', 0);
  pull(first, 'touchMove', 60);
  pull(first, 'touchCancel', 60);
  expect(screen.queryByText('Release to add', { includeHiddenElements: true })).toBeNull();
  expect(screen.queryByLabelText('Step name')).toBeNull();
  pull(first, 'touchStart', 0);
  pull(first, 'touchMove', 60);
  pull(first, 'touchEnd', 60);
  fill('Step name', 'Last');
  press('Save step');
  await screen.findByRole('button', { name: 'Step 2: Last' });
  // Pulling an earlier node inserts directly below it.
  const again = node(1, 'First');
  pull(again, 'touchStart', 0);
  pull(again, 'touchMove', 60);
  pull(again, 'touchEnd', 60);
  fill('Step name', 'Middle');
  press('Save step');
  await screen.findByRole('button', { name: 'Step 2: Middle' });
  expect(node(3, 'Last')).toBeTruthy();
});

it('shares a step by name across routines, copies it as a template and keeps recorded steps as followed', async () => {
  const app = render(<App />);
  await screen.findByRole('button', { name: 'Create my routine' });
  await createRecipe();
  navigate('Routines');
  press('Create my routine');
  fill('Routine name', 'Evening plan');
  press(today);
  press('Save routine');
  await addStep('Prepare', () => {
    fill('Step note', 'Evening only');
    press('Family recipe');
  });
  await addStep('Rinse');
  navigate('Today');
  press('Evening plan');
  press('Complete today');
  await screen.findByText('Completed today');

  navigate('Routines');
  press('Create my routine');
  fill('Routine name', 'Morning plan');
  press('Save routine');
  fireEvent.press(await screen.findByRole('button', { name: 'Add step' }));
  fill('Step name', 'prep');
  press('Existing step Prepare');
  press('Use this step');
  await screen.findByRole('button', { name: 'Step 1: Prepare' });

  fireEvent(node(1, 'Prepare'), 'longPress');
  press('Edit step');
  expect(
    screen.getByText('Used in Evening plan and Morning plan. Saving changes it in all of them.'),
  ).toBeTruthy();
  fill('Step note', 'Both routines');
  press('Save step');
  await closed('Save step');

  fireEvent.press(await screen.findByRole('button', { name: 'Add step' }));
  fill('Step name', 'Prepare');
  press('Existing step Prepare');
  press('Use as template');
  expect(screen.getByDisplayValue('Both routines')).toBeTruthy();
  fill('Step name', ' PREPARE ');
  press('Save step');
  expect(screen.getByText('A step named “Prepare” already exists.')).toBeTruthy();
  fill('Step name', 'Prepare lightly');
  fill('Step note', 'Morning only');
  press('Save step');
  await screen.findByRole('button', { name: 'Step 2: Prepare lightly' });

  press('Insert step before step 1');
  fill('Step name', 'rinse ');
  press('Save step');
  press('Use existing step');
  await screen.findByRole('button', { name: 'Step 1: Rinse' });
  expect(node(2, 'Prepare')).toBeTruthy();
  expect(node(3, 'Prepare lightly')).toBeTruthy();

  navigate('Recipes');
  press('Family recipe');
  press('Edit personal recipe');
  fill('Instructions', 'Stir slowly.');
  press('Save recipe');
  await screen.findByText('Stir slowly.');
  navigate('Routines');
  press('Evening plan');
  fireEvent(node(2, 'Rinse'), 'longPress');
  press('Move up');
  await screen.findByRole('button', { name: 'Step 1: Rinse' });
  navigate('Today');
  press('Evening plan');
  expect(screen.getByText('1. Rinse')).toBeTruthy();
  expect(screen.getByText('2. Prepare')).toBeTruthy();
  expect(screen.getByText('Both routines')).toBeTruthy();
  expect(screen.getByText('Stir slowly.')).toBeTruthy();
  expect(screen.queryByText('Morning only')).toBeNull();

  app.unmount();
  render(<App />);
  await screen.findByRole('tab', { name: 'Today' });
  navigate('History');
  press('Evening plan, Completed');
  expect(screen.getByText('1. Prepare')).toBeTruthy();
  expect(screen.getByText('2. Rinse')).toBeTruthy();
  expect(screen.getByText('Mix gently.')).toBeTruthy();
  expect(screen.getByText('Evening only')).toBeTruthy();
  expect(screen.queryByText('Stir slowly.')).toBeNull();
  expect(screen.queryByText('Both routines')).toBeNull();
});

it('removes steps from one routine, forgets unused ones and deletes a routine without losing its history', async () => {
  allowPhoneNotifications();
  render(<App />);
  await screen.findByRole('button', { name: 'Create my routine' });
  press('Create my routine');
  fill('Routine name', 'Night');
  press(today);
  fireEvent(screen.getByRole('switch', { name: 'Routine reminder' }), 'valueChange', true);
  press('Save routine');
  await addStep('Oil');
  await addStep('Solo');
  navigate('Routines');
  press('Create my routine');
  fill('Routine name', 'Day');
  press('Save routine');
  fireEvent.press(await screen.findByRole('button', { name: 'Add step' }));
  fill('Step name', 'Oil');
  press('Existing step Oil');
  press('Use this step');
  await screen.findByRole('button', { name: 'Step 1: Oil' });

  navigate('Routines');
  press('Night');
  fireEvent(node(2, 'Solo'), 'longPress');
  press('Remove from routine');
  await waitFor(() => {
    if (screen.queryByRole('button', { name: 'Step 2: Solo' })) throw new Error('still there');
  });
  fireEvent(node(1, 'Oil'), 'longPress');
  expect(screen.getByRole('button', { name: 'Move up', disabled: true })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Move down', disabled: true })).toBeTruthy();
  press('Close');
  press('Add step');
  fill('Step name', 'So');
  expect(screen.queryByRole('button', { name: 'Existing step Solo' })).toBeNull();
  press('Close');

  navigate('Today');
  press('Night');
  press('Complete today');
  await screen.findByText('Completed today');
  const time = new Date();
  time.setHours(20, 0, 0, 0);
  act(() => expect(tapPromptAt(time)).toBe(true));
  press('Edit routine');
  press('Delete routine');
  press('Confirm delete routine');
  await screen.findByText('Routine deleted');
  expect(screen.queryByRole('button', { name: 'Night' })).toBeNull();
  expect(tapPromptAt(time)).toBe(false);
  navigate('Routines');
  press('Day');
  expect(node(1, 'Oil')).toBeTruthy();
  navigate('History');
  press('Night, Completed');
  expect(screen.getByText('1. Oil')).toBeTruthy();
});

it('runs a step timer on the real clock, pauses and skips, with no rest after the last rep', async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2027, 0, 4, 9)); // Monday, local time.
  render(<App />);
  await screen.findByRole('button', { name: 'Create my routine' });
  press('Create my routine');
  fill('Routine name', 'Mask');
  press('Mon');
  press('Save routine');
  await addStep('Massage', () => {
    fireEvent(screen.getByRole('switch', { name: 'Timer' }), 'valueChange', true);
    expect(screen.queryByLabelText('Rest-time (m:ss)')).toBeNull();
    fill('Reps', '2');
    fill('On-time (m:ss)', '0:00');
    press('Save step');
    expect(screen.getByText('Enter an on-time in m:ss, longer than 0:00.')).toBeTruthy();
    fill('On-time (m:ss)', '0:30');
    fill('Rest-time (m:ss)', '0:10');
  });
  expect(screen.getByText('2 × 0:30 on, 0:10 rest')).toBeTruthy();
  navigate('Today');
  press('Mask');
  press('Start Massage timer');
  expect(screen.getByText('Rep 1 of 2 · On · 0:30')).toBeTruthy();
  act(() => jest.advanceTimersByTime(33_000));
  expect(screen.getByText('Rep 1 of 2 · Rest · 0:07')).toBeTruthy();
  press('Pause Massage timer');
  act(() => jest.advanceTimersByTime(60_000));
  expect(screen.getByText('Rep 1 of 2 · Rest · 0:07')).toBeTruthy();
  press('Resume Massage timer');
  press('Skip Massage timer phase');
  expect(screen.getByText('Rep 2 of 2 · On · 0:30')).toBeTruthy();
  // Away from the app: the clock moves on without ticks.
  act(() => {
    jest.setSystemTime(Date.now() + 25_000);
    jest.advanceTimersByTime(250);
  });
  expect(screen.getByText('Rep 2 of 2 · On · 0:05')).toBeTruthy();
  act(() => jest.advanceTimersByTime(5_000));
  expect(screen.getByText('Timer done')).toBeTruthy();
  expect(screen.queryByText(/Rest/)).toBeNull();
  press('Reset Massage timer');
  expect(screen.getByRole('button', { name: 'Start Massage timer' })).toBeTruthy();
});

it('shops for only selected ingredients plus manual items and retains purchases after relaunch', async () => {
  const app = render(<App />);
  await screen.findByRole('button', { name: 'Create my routine' });
  await createRecipe();
  press('Family recipe');
  press('Select ingredients for shopping');
  fireEvent.press(screen.getByRole('checkbox', { name: 'Ingredient A · one spoon' }));
  press('Add selected to shopping list');
  await screen.findByRole('checkbox', { name: 'Ingredient A · one spoon' });
  expect(screen.queryByRole('checkbox', { name: 'Ingredient B' })).toBeNull();
  fill('Shopping item', 'Towel');
  press('Add item');
  await screen.findByRole('checkbox', { name: 'Towel' });
  allowPhoneNotifications();
  press('Set shopping reminder');
  fill('Shopping date (YYYY-MM-DD)', '2099-01-01');
  fill('Shopping time (HH:MM)', '10:30');
  press('Save shopping reminder');
  await screen.findByText('Shopping reminder: 2099-01-01 · 10:30');
  await screen.findByRole('button', { name: 'Change shopping reminder' });
  navigate('Today');
  act(() => expect(tapPromptAt(new Date(2099, 0, 1, 10, 30))).toBe(true));
  expect(screen.getByText('Shopping list')).toBeTruthy();
  fireEvent.press(screen.getByRole('checkbox', { name: 'Towel' }));
  await screen.findByRole('checkbox', { name: 'Towel', checked: true });

  app.unmount();
  render(<App />);
  await screen.findByRole('tab', { name: 'Today' });
  navigate('Shopping');
  expect(screen.getByRole('checkbox', { name: 'Towel', checked: true })).toBeTruthy();
  expect(
    screen.getByRole('checkbox', { name: 'Ingredient A · one spoon', checked: false }),
  ).toBeTruthy();
  expect(screen.getByText('Shopping reminder: 2099-01-01 · 10:30')).toBeTruthy();
  navigate('Recipes');
  press('Family recipe');
  expect(screen.getByText('Ingredient B')).toBeTruthy();
});

it('shows reviewed guidance only after suitability checks and makes substitutions personal', async () => {
  jest.replaceProperty(reviewedContent, 'reviewedStarter', fixtureStarter);
  render(<App />);
  await screen.findByRole('button', { name: 'Start from a reviewed routine' });
  const start = () => {
    press('Start from a reviewed routine');
    press('Yes');
  };
  start();
  press('Yes');
  expect(
    screen.getByText(
      'No preparation is recommended. Talk with a healthcare professional about your symptoms.',
    ),
  ).toBeTruthy();
  press('Back');
  start();
  press('No');
  press('Yes');
  expect(
    screen.getByText(
      'No reviewed preparation fits your answers. You can still make a personal routine.',
    ),
  ).toBeTruthy();
  press('Back');
  start();
  press('No');
  press('No');
  expect(screen.getByText('Traditional use')).toBeTruthy();
  expect(screen.getByText('Evidence in humans')).toBeTruthy();
  expect(screen.getByText('When to stop')).toBeTruthy();
  press('Use reviewed routine');
  await screen.findByRole('button', { name: 'Edit routine' });
  press('Edit routine');
  fireEvent(node(1, 'Fixture step'), 'longPress');
  press('Edit step');
  fill('Step note', 'My private note');
  press('Save step');
  await closed('Save step');
  press('Back');
  await screen.findByText('My private note');
  expect(screen.getByText('Reviewed recipe')).toBeTruthy();
  press('Make a personal copy');
  fill('Ingredient 1 name', 'My substitution');
  press('Save recipe');
  await screen.findByText('My substitution');
  expect(screen.getByText('Personal recipe · Not reviewed by Tvacha')).toBeTruthy();
  expect(screen.queryByText('Evidence in humans')).toBeNull();
  navigate('Today');
  start();
  press('No');
  press('No');
  expect(screen.getByText('Fixture ingredient')).toBeTruthy();
  expect(screen.queryByText('My private note')).toBeNull();
  expect(screen.queryByText('My substitution')).toBeNull();
});

it('keeps a reviewed step intact under a free name when it clashes with a personal step', async () => {
  jest.replaceProperty(reviewedContent, 'reviewedStarter', fixtureStarter);
  render(<App />);
  await screen.findByRole('button', { name: 'Create my routine' });
  press('Create my routine');
  fill('Routine name', 'Mine');
  press('Save routine');
  await addStep('fixture step', () => fill('Step note', 'My way'));
  navigate('Routines');
  press('Start from a reviewed routine');
  press('Yes');
  press('No');
  press('No');
  press('Use reviewed routine');
  await screen.findByText('Routine added. Fixture step is Fixture step (2) here.');
  expect(screen.getByText('1. Fixture step (2)')).toBeTruthy();
  expect(screen.getByText('Reviewed recipe')).toBeTruthy();
  expect(screen.queryByText('My way')).toBeNull();
  navigate('Routines');
  press('Mine');
  expect(node(1, 'fixture step')).toBeTruthy();
  navigate('Routines');
  press('Start from a reviewed routine');
  press('Yes');
  press('No');
  press('No');
  press('Use reviewed routine');
  await screen.findByRole('header', { name: 'Reviewed dry-feel fixture (2)' });
  // Same reviewed step again, so it is reused rather than renamed.
  expect(screen.getByText('1. Fixture step (2)')).toBeTruthy();
});

it('opens a closed planner from a routine reminder, keeps recurrence after skipping and replaces obsolete prompts', async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2027, 0, 4, 9)); // Monday, local time.
  allowPhoneNotifications();
  const app = render(<App />);
  await screen.findByRole('button', { name: 'Create my routine' });
  press('Create my routine');
  fill('Routine name', 'Weekday routine');
  press('Mon');
  press('Tue');
  fireEvent(screen.getByRole('switch', { name: 'Routine reminder' }), 'valueChange', true);
  press('Save routine');
  // No step yet, so nothing to remind about.
  await screen.findByRole('button', { name: 'Add step' });
  expect(tapPromptAt(new Date(2027, 0, 4, 20))).toBe(false);
  await addStep('Apply my usual cream');

  app.unmount();
  jest.setSystemTime(new Date(2027, 0, 4, 20));
  expect(tapPromptAt(new Date())).toBe(true);
  render(<App />);
  await screen.findByText('1. Apply my usual cream');
  press('Skip today');
  await screen.findByText('Skipped today');
  expect(screen.getByText('Next occurrence: 2027-01-05 · 20:00')).toBeTruthy();

  act(() => {
    jest.setSystemTime(new Date(2027, 0, 5, 20));
    jest.advanceTimersByTime(15_000);
    expect(tapPromptAt(new Date())).toBe(true);
  });
  expect(screen.getByRole('button', { name: 'Complete today' })).toBeTruthy();
  press('Edit routine');
  press('Start: Weekday routine');
  fill('Routine time (HH:MM)', '21:00');
  press('Save routine');
  await screen.findByText('Mon, Tue · 21:00');
  act(() => {
    expect(tapPromptAt(new Date(2027, 0, 5, 20))).toBe(false);
    expect(tapPromptAt(new Date(2027, 0, 5, 21))).toBe(true);
  });
  press('Edit routine');
  press('Start: Weekday routine');
  fireEvent(screen.getByRole('switch', { name: 'Routine reminder' }), 'valueChange', false);
  press('Save routine');
  await closed('Save routine');
  expect(tapPromptAt(new Date(2027, 0, 5, 21))).toBe(false);
});

it('browses Tvacha recipes by skin goal and kitchen, then shops for one and keeps a personal copy', async () => {
  render(<App />);
  await screen.findByRole('tab', { name: 'Today' });
  navigate('Recipes');
  expect(screen.queryByRole('button', { name: 'Create my routine' })).toBeNull();
  expect(await screen.findByRole('button', { name: 'Golden ubtan' })).toBeTruthy();
  // Development builds ask for drafts too.
  expect(fetchLibrary).toHaveBeenCalledWith(
    'http://knowledge.test/library?drafts=1',
    expect.anything(),
  );

  press('Less dry feel');
  expect(screen.queryByRole('button', { name: 'Golden ubtan' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Honey & curd' })).toBeTruthy();
  fireEvent.press(screen.getByRole('checkbox', { name: 'Sesame oil' }));
  expect(screen.getByText('Ready to make')).toBeTruthy();

  press('Mukha abhyanga');
  expect(
    screen.getByText(
      'Not reviewed by a skin professional. Patch test first; stop if your skin reacts.',
    ),
  ).toBeTruthy();
  expect(screen.getByText('Are you allergic to sesame?')).toBeTruthy();
  expect(screen.getByText('Before you start')).toBeTruthy();
  expect(screen.getByText('A few drops go a long way.')).toBeTruthy();
  expect(screen.getByLabelText('Leave on: 5 min')).toBeTruthy();
  press('Select ingredients for shopping');
  press('Select all ingredients');
  press('Add selected to shopping list');
  expect(await screen.findByRole('checkbox', { name: 'Sesame oil · ½ tsp' })).toBeTruthy();

  navigate('Recipes');
  press('Golden ubtan');
  press('Make a personal copy');
  expect(screen.getByDisplayValue('Golden ubtan (personal)')).toBeTruthy();
  press('Save recipe');
  expect(await screen.findByRole('header', { name: 'Golden ubtan (personal)' })).toBeTruthy();
  expect(screen.getByText('Personal recipe · Not reviewed by Tvacha')).toBeTruthy();
  navigate('Recipes');
  expect(screen.getByRole('button', { name: 'Golden ubtan (personal)' })).toBeTruthy();
});

it('says when Tvacha recipes cannot load, keeps personal recipes usable, and loads them on retry', async () => {
  fetchLibrary.mockRejectedValueOnce(new Error('Network request failed'));
  render(<App />);
  await screen.findByRole('tab', { name: 'Today' });
  navigate('Recipes');
  expect(
    await screen.findByText(
      'Could not load Tvacha recipes. Check your connection and try again. Your own recipes are below.',
    ),
  ).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Create personal recipe' })).toBeTruthy();
  press('Try again');
  expect(await screen.findByRole('button', { name: 'Golden ubtan' })).toBeTruthy();
  expect(screen.queryByText(/Could not load Tvacha recipes/)).toBeNull();
});

it("runs a step for its recipe's leave-on time, unless the step has a timer of its own", async () => {
  render(<App />);
  await screen.findByRole('tab', { name: 'Today' });
  navigate('Routines');
  press('Create my routine');
  fill('Routine name', 'Evening glow');
  press('Save routine');
  await addStep('Ubtan', () => {
    press('Golden ubtan');
    expect(
      screen.getByText(
        "Runs for Golden ubtan's leave-on time, 10:00. Turn on Timer to set your own.",
      ),
    ).toBeTruthy();
    press('Honey & curd');
  });
  expect(screen.getByText('15:00')).toBeTruthy();
  await addStep('Massage', () => {
    press('Mukha abhyanga');
    fireEvent(screen.getByRole('switch', { name: 'Timer' }), 'valueChange', true);
    fill('On-time (m:ss)', '3:00');
  });
  expect(screen.getByText('3:00')).toBeTruthy();
  expect(screen.queryByText('5:00')).toBeNull();
});
