import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ShoppingItem } from '@/domain/types';
import { usePalette } from '@/theme';
import { Card, Check, Copy, Label, Meter } from '@/ui';

// The list with progress, unchecked items first and the rest under "In the basket".
export function ShoppingList({
  items,
  saving,
  check,
}: {
  items: ShoppingItem[];
  saving: boolean;
  check: (id: number) => void;
}) {
  const t = usePalette();
  const picked = items.filter(item => item.checked).length;
  // One keyed list, so items keep their state when they move.
  const ordered = [...items].sort((a, b) => Number(a.checked) - Number(b.checked));
  return (
    <Card flush>
      <View style={s.progress}>
        <View style={s.head}>
          <Label icon="shopping">To pick up</Label>
          <Copy small muted>{`${picked} of ${items.length} picked up`}</Copy>
        </View>
        <Meter
          value={items.length ? picked / items.length : 0}
          label={`${picked} of ${items.length} items picked up`}
        />
      </View>
      {ordered.map((item, i) => (
        <Fragment key={item.id}>
          {item.checked && (i === 0 || !ordered[i - 1].checked) && (
            <View style={[s.divider, { borderColor: t.line }]}>
              <Label icon="basket">In the basket</Label>
            </View>
          )}
          <Check
            label={item.label}
            checked={item.checked}
            disabled={saving}
            onPress={() => check(item.id)}
          />
        </Fragment>
      ))}
    </Card>
  );
}

const s = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  progress: { gap: 10, padding: 18, paddingBottom: 10 },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    paddingTop: 14,
    paddingBottom: 4,
    marginTop: 6,
    paddingHorizontal: 18,
  },
});
