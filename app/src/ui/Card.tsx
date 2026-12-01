import { Children, Fragment, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { usePalette } from '@/theme';

import { shared } from './styles';

export function Card({
  children,
  style,
  flush,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  flush?: boolean;
}) {
  const t = usePalette();
  return (
    <View
      style={[
        shared.card,
        flush && s.flush,
        {
          backgroundColor: t.surface,
          borderColor: t.dark ? t.line : 'transparent',
          boxShadow: t.shadow,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

// Wrapping horizontal group, such as a set of buttons or chips.
export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[shared.row, style]}>{children}</View>;
}

// Grouped list: one card, rows divided by inset hairlines.
export function List({ children }: { children: ReactNode }) {
  const t = usePalette();
  const rows = Children.toArray(children).filter(Boolean);
  return (
    <Card flush>
      {rows.map((row, i) => (
        <Fragment key={i}>
          {i > 0 && <View style={[shared.separator, { backgroundColor: t.line }]} />}
          {row}
        </Fragment>
      ))}
    </Card>
  );
}

const s = StyleSheet.create({
  flush: { padding: 0, gap: 0, overflow: 'hidden' },
});
