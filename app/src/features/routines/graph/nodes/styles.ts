import { StyleSheet } from 'react-native';

import { radius } from '@/theme';

// Shared node geometry for the routine graph.
export const nodeStyles = StyleSheet.create({
  node: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    minHeight: 72,
  },
  number: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8 },
  title: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
});

// "01", "02"…
export const ordinal = (position: number) => String(position).padStart(2, '0');
