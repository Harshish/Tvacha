/// <reference types="jest" />
import { fireEvent, render, screen } from '@testing-library/react-native';

import App from '@/App';
import { fetchRecipes, type Recipe } from '@/recipes/api';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/recipes/api', () => ({ fetchRecipes: jest.fn() }));
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

const recipe: Recipe = {
  id: 'besan-malai',
  name: 'Besan & malai',
  summary: 'Chickpea flour softened with fresh cream.',
  steps: ['Stir the cream into the flour.', 'Rinse and pat dry.'],
  leaveOnMinutes: 10,
  ingredients: [{ name: 'Chickpea flour', amount: 1, unit: 'tbsp' }],
};

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const openTab = (name: string) => fireEvent.press(screen.getByRole('tab', { name }));

beforeEach(() => {
  jest.mocked(fetchRecipes).mockResolvedValue([recipe]);
});

test('browses recipes from the server', async () => {
  render(<App />);
  openTab('Recipes');
  fireEvent.press(await screen.findByRole('button', { name: 'Besan & malai' }));
  expect(screen.getByText('1 tbsp Chickpea flour')).toBeOnTheScreen();
  expect(screen.getByText('Leave on for 10 min.')).toBeOnTheScreen();
  press('Back');
  expect(await screen.findByRole('header', { name: 'Recipes' })).toBeOnTheScreen();
});

test('offers a retry when recipes fail to load', async () => {
  jest.mocked(fetchRecipes).mockRejectedValueOnce(new Error('offline'));
  render(<App />);
  openTab('Recipes');
  fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('button', { name: 'Besan & malai' })).toBeOnTheScreen();
});

test('creates, edits and deletes a routine', async () => {
  render(<App />);
  openTab('Routines');
  expect(await screen.findByText('No routines yet.')).toBeOnTheScreen();
  press('New routine');
  fireEvent.changeText(screen.getByLabelText('Name'), 'Morning');
  fireEvent.changeText(screen.getByLabelText('Steps, one per line'), 'Cleanse\n\nMoisturise');
  press('Save routine');
  fireEvent.press(await screen.findByRole('button', { name: 'Morning' }));
  expect(await screen.findByDisplayValue('Cleanse\nMoisturise')).toBeOnTheScreen();
  press('Delete routine');
  expect(await screen.findByText('No routines yet.')).toBeOnTheScreen();
});
