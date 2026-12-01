import {
  dropSlot,
  insertItem,
  moveItem,
  nearestSlot,
  node,
  nudgeMinutes,
  slot,
  slotCount,
  slotOf,
} from '@/routines/chain';

test('moving and inserting keep every other step in order', () => {
  expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
  expect(moveItem(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c']);
  expect(insertItem(['a', 'c'], 1, 'b')).toEqual(['a', 'b', 'c']);
});

test('dragging a step down lifts the ones it passes; dragging up pushes them down', () => {
  const down = { kind: 'move', from: 0, to: 2 } as const;
  expect([0, 1, 2, 3].map(i => slotOf(i, down))).toEqual([2, 0, 1, 3]);
  const up = { kind: 'move', from: 3, to: 1 } as const;
  expect([0, 1, 2, 3].map(i => slotOf(i, up))).toEqual([0, 2, 3, 1]);
});

test('a suggestion held over a gap opens it, and nothing moves while it is off the chain', () => {
  const over = { kind: 'new', to: 1 } as const;
  expect([0, 1, 2].map(i => slotOf(i, over))).toEqual([0, 2, 3]);
  expect(slotCount(3, over)).toBe(5);
  const off = { kind: 'new', to: null } as const;
  expect([0, 1, 2].map(i => slotOf(i, off))).toEqual([0, 1, 2]);
  expect(slotCount(3, off)).toBe(4);
});

test('a drag snaps to the nearest slot', () => {
  expect(nearestSlot(-40, 3)).toBe(0);
  expect(nearestSlot(slot * 1.4, 3)).toBe(1);
  expect(nearestSlot(slot * 9, 3)).toBe(2);
  expect(dropSlot(node / 2 + slot * 2, 3)).toBe(2);
  expect(dropSlot(node / 2 + slot * 3, 3)).toBe(3);
  expect(dropSlot(slot * 8, 3)).toBeNull();
  expect(dropSlot(-200, 3)).toBeNull();
});

test('minutes move through comfortable values and stop at the ends', () => {
  expect(nudgeMinutes(5, 1)).toBe(8);
  expect(nudgeMinutes(5, -1)).toBe(3);
  expect(nudgeMinutes(4, 1)).toBe(5);
  expect(nudgeMinutes(1, -1)).toBe(1);
  expect(nudgeMinutes(60, 1)).toBe(75);
  expect(nudgeMinutes(70, -1)).toBe(60);
  expect(nudgeMinutes(180, 1)).toBe(180);
});
