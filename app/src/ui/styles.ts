import { StyleSheet } from 'react-native';

import { radius, space } from '@/theme';

// Text and layout styles shared across primitives.
export const shared = StyleSheet.create({
  copy: { fontSize: 16, lineHeight: 24 },
  small: { fontSize: 14, lineHeight: 20 },
  label: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  rowTitle: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 74 },
  disabled: { opacity: 0.4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 72,
  },
  card: { gap: space.lg, padding: 20, borderRadius: radius.card, borderWidth: 1 },
});

// Pressable style callbacks get `hovered` on web.
export type PressState = { pressed: boolean; hovered?: boolean };
