import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { layout, space } from '@/theme';

// Full-width band with centred, padded content.
export function Section({
  children,
  band,
  style,
}: {
  children: ReactNode;
  band?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={{ backgroundColor: band }}>
      <View style={[s.inner, style]}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  inner: {
    width: '100%',
    maxWidth: layout.wide,
    alignSelf: 'center',
    paddingHorizontal: 20,
    gap: space.lg,
  },
});
