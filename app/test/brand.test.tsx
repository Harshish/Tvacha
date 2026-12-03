/// <reference types="jest" />
import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { BrandSplash } from '@/brand/BrandSplash';
import { FeatherMark } from '@/brand/FeatherMark';
import { LiveLogo, LogoLoader } from '@/brand/LiveLogo';
import { Logo } from '@/brand/Logo';
import { fanAngle, PHI, plumes } from '@/brand/markGeometry';
import { HeroDecor } from '@/ui/decor/HeroDecor';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@/brand/FeatherMark', () => ({ FeatherMark: jest.fn(() => null) }));
jest.mock('@/ui/decor/HeroDecor', () => ({ HeroDecor: jest.fn(() => null) }));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const mark = () => jest.mocked(FeatherMark).mock.calls.at(-1)?.[0];

test('the static logo, saving logo and loader use the same feather mark', () => {
  const { unmount } = render(<Logo height={24} />);
  expect(screen.getByRole('image', { name: 'Tvacha' })).toBeOnTheScreen();
  expect(mark()).toMatchObject({ size: 24, breathe: false });

  unmount();
  const live = render(<LiveLogo height={24} busy />);
  expect(screen.getByRole('image', { name: 'Tvacha, saving' })).toBeOnTheScreen();
  expect(mark()).toMatchObject({ size: 24, breathe: true });

  live.unmount();
  render(<LogoLoader label="Opening your journal" />);
  expect(screen.getByRole('progressbar', { name: 'Opening your journal' })).toBeOnTheScreen();
  expect(mark()).toMatchObject({ size: 64, breathe: true });
});

test('the splash keeps only the brand lockup, without page decoration', async () => {
  render(<BrandSplash ready={false} onDone={jest.fn()} />);
  await act(async () => {});
  expect(screen.getByRole('image', { name: 'Tvacha' })).toBeOnTheScreen();
  expect(FeatherMark).toHaveBeenCalled();
  expect(HeroDecor).not.toHaveBeenCalled();
});

test('the splash unfurls the mark, waits for readiness, then leaves once', async () => {
  const onDone = jest.fn();
  const { rerender } = render(<BrandSplash ready={false} onDone={onDone} />);
  await act(async () => {});
  expect(mark()).toMatchObject({ unfurl: true, breathe: false });
  act(() => jest.advanceTimersByTime(1100));
  expect(mark()).toMatchObject({ breathe: true });
  expect(onDone).not.toHaveBeenCalled();

  rerender(<BrandSplash ready onDone={onDone} />);
  expect(mark()).toMatchObject({ breathe: false });
  act(() => jest.advanceTimersByTime(300));
  expect(onDone).toHaveBeenCalledTimes(1);
});

test('a ready splash still lets the shared unfurl finish', async () => {
  const onDone = jest.fn();
  render(<BrandSplash ready onDone={onDone} />);
  await act(async () => {});
  act(() => jest.advanceTimersByTime(1099));
  expect(onDone).not.toHaveBeenCalled();
  act(() => jest.advanceTimersByTime(1));
  act(() => jest.advanceTimersByTime(300));
  expect(onDone).toHaveBeenCalledTimes(1);
});

test('Reduce Motion shows a still mark and skips intro and exit delays', async () => {
  jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(true);
  const onDone = jest.fn();
  const { rerender } = render(<BrandSplash ready={false} onDone={onDone} />);
  await act(async () => {});
  expect(mark()).toMatchObject({ unfurl: false, breathe: false });
  expect(onDone).not.toHaveBeenCalled();
  rerender(<BrandSplash ready onDone={onDone} />);
  expect(onDone).toHaveBeenCalledTimes(1);
});

test('enabling Reduce Motion during launch finishes without waiting for the intro', async () => {
  const listener = jest.spyOn(AccessibilityInfo, 'addEventListener');
  const onDone = jest.fn();
  render(<BrandSplash ready onDone={onDone} />);
  await act(async () => {});
  const change = listener.mock.calls.find(([event]) => event === 'reduceMotionChanged')?.[1];
  expect(change).toBeDefined();
  act(() => change?.(true));
  expect(mark()).toMatchObject({ unfurl: false, breathe: false });
  expect(onDone).toHaveBeenCalledTimes(1);
  act(() => jest.advanceTimersByTime(3000));
  expect(onDone).toHaveBeenCalledTimes(1);
});

test('unmounting during the intro cancels the splash completion', async () => {
  const onDone = jest.fn();
  const { unmount } = render(<BrandSplash ready onDone={onDone} />);
  await act(async () => {});
  unmount();
  act(() => jest.advanceTimersByTime(3000));
  expect(onDone).not.toHaveBeenCalled();
});

test('the feather mark follows its golden-ratio construction', () => {
  expect(plumes.map(p => p.angle)).toEqual([-fanAngle, fanAngle, 0]);
  expect(fanAngle).toBe(36);
  for (const p of plumes) {
    expect(p.eye.ry / p.eye.rx).toBeCloseTo(PHI);
    expect(p.eye.rx / p.heart.rx).toBeCloseTo(PHI);
  }
  // Side plumes have 1/phi of the centre's area: their eyes scale with length.
  expect((plumes[0].eye.ry / plumes[2].eye.ry) ** 2).toBeCloseTo(1 / PHI);
});
