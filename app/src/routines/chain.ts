import type { Step } from './store';

// Geometry and rules for the step chain editor. Every node sits in a fixed slot, so a drag maps to a slot by arithmetic.

export const node = 56; // A step row: circle, name and minutes.
export const gap = 28; // The connector between two steps, where a step can be inserted.
export const slot = node + gap;
export const circle = 44;

// While dragging: an existing step from `from` towards `to`, or a new one towards `to` (null while outside the chain).
export type Drag = { kind: 'move'; from: number; to: number } | { kind: 'new'; to: number | null };

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function insertItem<T>(list: T[], index: number, item: T): T[] {
  return [...list.slice(0, index), item, ...list.slice(index)];
}

// The slot step `i` shows in while a drag is under way: its neighbours step aside to open a gap.
export function slotOf(i: number, drag: Drag | null): number {
  if (!drag) return i;
  if (drag.kind === 'new') return drag.to !== null && i >= drag.to ? i + 1 : i;
  const { from, to } = drag;
  if (i === from) return to;
  if (from < to && i > from && i <= to) return i - 1;
  if (to < from && i >= to && i < from) return i + 1;
  return i;
}

// Slots in use, counting the "Add a step" node at the end.
export const slotCount = (count: number, drag: Drag | null) =>
  count + 1 + (drag?.kind === 'new' && drag.to !== null ? 1 : 0);

// The slot nearest to a node whose top is `y` below the chain's top, among `count` slots.
export const nearestSlot = (y: number, count: number) =>
  Math.max(0, Math.min(count - 1, Math.round(y / slot)));

// Where a new step held at `y` (its centre, from the chain's top) would land, or null when it is off the chain.
export function dropSlot(y: number, count: number): number | null {
  if (y < -gap || y > (count + 1) * slot + gap) return null;
  return Math.max(0, Math.min(count, Math.round((y - node / 2) / slot)));
}

// A step's timer runs from 1 minute to 3 hours.
export const clampMinutes = (minutes: number) => Math.max(1, Math.min(180, Math.round(minutes)));

// Minutes go up and down through comfortable values.
export const minuteSteps = [1, 2, 3, 5, 8, 10, 12, 15, 20, 25, 30, 45, 60];
// Past an hour, a quarter at a time.
export function nudgeMinutes(minutes: number, direction: 1 | -1): number {
  if (direction === 1 && minutes >= 60) return clampMinutes(minutes + 15);
  if (direction === -1 && minutes > 60) return Math.max(60, minutes - 15);
  if (direction === 1) return minuteSteps.find(m => m > minutes) ?? minutes;
  return [...minuteSteps].reverse().find(m => m < minutes) ?? minutes;
}

export const totalMinutes = (steps: Step[]) => steps.reduce((sum, step) => sum + step.minutes, 0);

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Common steps, with a typical length, offered beside the chain to drag in or tap.
export const suggestions: { name: string; minutes: number }[] = [
  { name: 'Oil cleanse', minutes: 3 },
  { name: 'Cleanse', minutes: 2 },
  { name: 'Steam', minutes: 5 },
  { name: 'Exfoliate', minutes: 2 },
  { name: 'Face pack', minutes: 15 },
  { name: 'Rose water mist', minutes: 1 },
  { name: 'Serum', minutes: 1 },
  { name: 'Facial massage', minutes: 5 },
  { name: 'Moisturise', minutes: 1 },
  { name: 'Sunscreen', minutes: 1 },
  { name: 'Lip balm', minutes: 1 },
];
