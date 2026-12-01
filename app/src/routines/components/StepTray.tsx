import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { tint, usePalette } from '@/theme';
import { Glyph, shared } from '@/ui';

import type { suggestions } from '../chain';
import { stepGlyph } from '../glyphs';
import { webGrab } from './StepNode';
import { usePan } from './usePan';

export type Suggestion = (typeof suggestions)[number];

export type TrayDrag = {
  onAdd: (item: Suggestion) => void;
  onLift: (item: Suggestion, x: number, y: number) => void;
  onLiftMove: (x: number, y: number) => void;
  onLiftDrop: () => void;
};

// Common steps to drag into the chain, or tap to add at the end.
export function StepTray({
  items,
  lifted,
  ...drag
}: { items: Suggestion[]; lifted?: string } & TrayDrag) {
  const t = usePalette();
  if (items.length === 0) return null;
  return (
    <View style={s.tray}>
      <Text style={[shared.label, { color: t.muted }]}>Drag in a step, or tap to add</Text>
      <View style={shared.row}>
        {items.map(item => (
          <TrayChip key={item.name} item={item} lifted={lifted === item.name} {...drag} />
        ))}
      </View>
    </View>
  );
}

// A movement past this many points turns a tap into a drag.
const slop = 6;

function TrayChip({ item, lifted, ...drag }: { item: Suggestion; lifted: boolean } & TrayDrag) {
  const t = usePalette();
  const [pressed, setPressed] = useState(false);
  const moving = useRef(false);
  const pan = usePan({
    // Until it moves, the page may still take the touch to scroll.
    onPanResponderTerminationRequest: () => !moving.current,
    onPanResponderGrant: () => {
      moving.current = false;
      setPressed(true);
    },
    onPanResponderMove: (_, g) => {
      if (!moving.current && Math.hypot(g.dx, g.dy) > slop) {
        moving.current = true;
        drag.onLift(item, g.moveX, g.moveY);
      }
      if (moving.current) drag.onLiftMove(g.moveX, g.moveY);
    },
    onPanResponderRelease: () => {
      setPressed(false);
      if (moving.current) drag.onLiftDrop();
      else drag.onAdd(item);
      moving.current = false;
    },
    onPanResponderTerminate: () => {
      setPressed(false);
      if (moving.current) drag.onLiftDrop();
      moving.current = false;
    },
  });
  return (
    <View
      {...pan}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`Add ${item.name}`}
      accessibilityHint="Or drag it into the chain"
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={e => {
        if (e.nativeEvent.actionName === 'activate') drag.onAdd(item);
      }}
      style={[
        s.chip,
        { backgroundColor: pressed ? tint(t.sky, 0.22) : t.fill, opacity: lifted ? 0.35 : 1 },
        webGrab(false),
      ]}
    >
      <Glyph name={stepGlyph(item.name)} size={24} />
      <Text style={[s.text, { color: t.ink }]}>{item.name}</Text>
      <Text style={[s.minutes, { color: t.muted }]}>{item.minutes}m</Text>
    </View>
  );
}

// The chip as it floats under the finger.
export function ChipFace({ item }: { item: Suggestion }) {
  const t = usePalette();
  return (
    <View style={[s.chip, s.face, { backgroundColor: t.surface, boxShadow: t.lift }]}>
      <Glyph name={stepGlyph(item.name)} size={24} />
      <Text style={[s.text, { color: t.ink }]}>{item.name}</Text>
      <Text style={[s.minutes, { color: t.muted }]}>{item.minutes}m</Text>
    </View>
  );
}

export const chipHeight = 40;

const s = StyleSheet.create({
  tray: { gap: 10 },
  chip: {
    height: chipHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 8,
    paddingRight: 14,
    borderRadius: chipHeight / 2,
  },
  face: { alignSelf: 'flex-start' },
  text: { fontSize: 14, fontWeight: '600' },
  minutes: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
