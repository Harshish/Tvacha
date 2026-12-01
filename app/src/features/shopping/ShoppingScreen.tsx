import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { setShoppingReminder, toggleShoppingItem } from '@/domain/shopping';
import { Reveal } from '@/motion';
import { useNow } from '@/state/clock';
import { usePlan } from '@/state/PlanContext';
import { usePalette } from '@/theme';
import { Button, Card, ChapterTitle, EmptyState, Field, Notice } from '@/ui';

import { ShoppingList } from './components/ShoppingList';
import { ShoppingReminderCard } from './components/ShoppingReminderCard';
import { useAddShopping } from './useAddShopping';

// The shopping list: add items, check them off, and set a reminder to shop.
export function ShoppingScreen() {
  const t = usePalette();
  const { plan, saving, commit } = usePlan();
  const { now } = useNow();
  const addShopping = useAddShopping();
  const [label, setLabel] = useState('');

  function setReminder(date: number | undefined, done: () => void) {
    // Ask for notification permission only when turning a reminder on, not when changing one.
    const turningOn = date !== undefined && (plan.shoppingReminder ?? 0) <= Date.now();
    commit(setShoppingReminder(plan, date), {
      done,
      reminders: turningOn ? 'enable' : 'refresh',
      toast: date === undefined ? 'Shopping reminder off' : 'Shopping reminder set',
    });
  }

  return (
    <>
      <ChapterTitle
        title="Shopping list"
        hindi="खरीदारी"
        eyebrow="Errands"
        color={t.sky}
        sprig="ashwagandha"
        detail="Ingredients from your recipes and anything else you need."
      />
      <Card>
        <View style={s.add}>
          <View style={{ flex: 1, minWidth: 200 }}>
            <Field
              label="Shopping item"
              icon="basket"
              placeholder="Cotton towel"
              value={label}
              onChange={setLabel}
            />
          </View>
          <Button
            primary="add"
            label="Add item"
            disabled={saving || !label.trim()}
            onPress={() => addShopping([label.trim()], () => setLabel(''))}
          />
        </View>
      </Card>
      {plan.shopping.length === 0 ? (
        <Card>
          <EmptyState
            title="No shopping items yet"
            sprig="turmeric"
            color={t.sky}
            body="Add items here, or pick ingredients from a recipe."
          />
        </Card>
      ) : (
        <Reveal delay={60}>
          <ShoppingList
            items={plan.shopping}
            saving={saving}
            check={id => commit(toggleShoppingItem(plan, id))}
          />
        </Reveal>
      )}
      {Platform.OS === 'web' ? (
        <Notice tone="info">Phone reminders are not available in the browser.</Notice>
      ) : (
        <ShoppingReminderCard
          reminder={plan.shoppingReminder}
          now={now}
          saving={saving}
          setReminder={setReminder}
        />
      )}
    </>
  );
}

const s = StyleSheet.create({
  add: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 },
});
