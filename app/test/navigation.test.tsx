/// <reference types="jest" />
import { fireEvent, render, screen } from '@testing-library/react-native';

import { InlineLink } from '@/navigation/components/InlineLink';
import { TabBar } from '@/navigation/components/TabBar';
import { destinations } from '@/navigation/routes';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

test('phone navigation keeps labels and selected state while switching sections', () => {
  const open = jest.fn();
  const { rerender } = render(<TabBar active="today" open={open} />);
  expect(screen.getByRole('tab', { name: 'Today', selected: true })).toBeOnTheScreen();
  for (const [, label] of destinations) {
    expect(screen.getByRole('tab', { name: label })).toBeOnTheScreen();
  }
  fireEvent.press(screen.getByRole('tab', { name: 'Recipes' }));
  expect(open).toHaveBeenLastCalledWith('recipes');
  expect(screen.getByRole('tab', { name: 'Recipes', selected: true })).toBeOnTheScreen();

  rerender(<TabBar active="routines" open={open} />);
  expect(screen.getByRole('tab', { name: 'Routines', selected: true })).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('tab', { name: 'Routines' }));
  expect(open).toHaveBeenLastCalledWith('routines');
});

test.each(destinations)(
  'desktop %s keeps its label, selected state and press action',
  (tab, label) => {
    const onPress = jest.fn();
    render(<InlineLink tab={tab} label={label} compact current onPress={onPress} />);
    const link = screen.getByRole('link', { name: `${label} section`, selected: true });
    fireEvent.press(link);
    expect(onPress).toHaveBeenCalledTimes(1);
  },
);
