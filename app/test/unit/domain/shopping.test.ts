import { emptyPlan } from '@/domain/plan';
import {
  addedMessage,
  addShoppingItems,
  itemsLeft,
  parseReminder,
  toggleShoppingItem,
  upcomingReminder,
} from '@/domain/shopping';

it('adds items unchecked with the next ids, and toggles one', () => {
  const plan = addShoppingItems(addShoppingItems(emptyPlan, ['Towel']), ['Honey', 'Oats']);
  expect(plan.shopping).toEqual([
    { id: 1, label: 'Towel', checked: false },
    { id: 2, label: 'Honey', checked: false },
    { id: 3, label: 'Oats', checked: false },
  ]);
  const checked = toggleShoppingItem(plan, 2);
  expect(checked.shopping[1].checked).toBe(true);
  expect(itemsLeft(checked)).toBe(2);
  expect(toggleShoppingItem(checked, 2).shopping[1].checked).toBe(false);
});

it('confirms how many items were added', () => {
  expect(addedMessage(1)).toBe('Added to your list');
  expect(addedMessage(3)).toBe('3 items added to your list');
});

describe('parseReminder', () => {
  const now = +new Date(2027, 0, 4, 9);

  it('accepts a future local date and time', () =>
    expect(parseReminder('2027-01-04', '10:30', now)).toBe(+new Date(2027, 0, 4, 10, 30)));

  it.each([
    ['2027-01-04', '09:00'],
    ['2027-01-03', '10:00'],
    ['2027-02-30', '10:00'],
    ['2027-1-4', '10:00'],
    ['2027-01-04', '24:00'],
    ['tomorrow', '10:00'],
  ])('rejects %p at %p', (day, time) => expect(parseReminder(day, time, now)).toBeUndefined());
});

it('only treats a reminder still to come as upcoming', () => {
  const now = new Date(2027, 0, 4, 9);
  expect(upcomingReminder(+now + 1, now)).toEqual(new Date(+now + 1));
  expect(upcomingReminder(+now, now)).toBeUndefined();
  expect(upcomingReminder(undefined, now)).toBeUndefined();
});
