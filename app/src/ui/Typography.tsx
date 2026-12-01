import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useDisplayFace, useHandwriting, usePalette } from '@/theme';

import { Icon, type IconName } from './Icon';
import { shared } from './styles';

// [fontSize, lineHeight, letterSpacing]. The two largest sizes are handwritten once the brand fonts load.
const headingSizes = {
  xl: [36, 48, -1],
  lg: [28, 38, -0.6],
  md: [22, 28, -0.4],
  sm: [18, 24, -0.2],
} as const;
export type HeadingSize = keyof typeof headingSizes;

export function Heading({
  children,
  size = 'lg',
  color,
}: {
  children: ReactNode;
  size?: HeadingSize;
  color?: string;
}) {
  const [fontSize, lineHeight, letterSpacing] = headingSizes[size];
  const t = usePalette();
  const handwriting = useHandwriting();
  return (
    <Text
      accessibilityRole="header"
      style={[
        s.heading,
        { fontSize, lineHeight, letterSpacing, color: color ?? t.ink },
        (size === 'xl' || size === 'lg') && handwriting,
      ]}
    >
      {children}
    </Text>
  );
}

export function Copy({
  children,
  muted,
  small,
}: {
  children: ReactNode;
  muted?: boolean;
  small?: boolean;
}) {
  const t = usePalette();
  return (
    <Text style={[shared.copy, small && shared.small, { color: muted ? t.muted : t.body }]}>
      {children}
    </Text>
  );
}

// Short uppercase label, optionally led by an icon.
export function Label({
  children,
  icon,
  color,
}: {
  children: ReactNode;
  icon?: IconName;
  color?: string;
}) {
  const t = usePalette();
  const text = <Text style={[shared.label, { color: color ?? t.ink }]}>{children}</Text>;
  return icon ? (
    <View style={s.labelRow}>
      <Icon name={icon} size={15} color={color} />
      {text}
    </View>
  ) : (
    text
  );
}

// Small two-part eyebrow: an optional Hindi word, then an English label.
export function Eyebrow({ hindi, label }: { hindi?: string; label: string }) {
  const t = usePalette();
  const fontFamily = useDisplayFace();
  return (
    <View style={s.eyebrow}>
      {hindi && (
        <Text accessibilityLanguage="hi" style={[s.hindi, { fontFamily, color: t.accentText }]}>
          {hindi}
        </Text>
      )}
      <Text style={[s.eyebrowText, { color: t.muted }]}>{label}</Text>
    </View>
  );
}

export function SectionTitle({
  label,
  title,
  action,
}: {
  label: string;
  title: string;
  action?: ReactNode;
}) {
  const t = usePalette();
  return (
    <View style={s.sectionHead}>
      <View style={{ gap: 2, flexShrink: 1 }}>
        <Text style={[shared.label, { color: t.accentText }]}>{label}</Text>
        <Heading size="md">{title}</Heading>
      </View>
      {action}
    </View>
  );
}

const s = StyleSheet.create({
  heading: { fontWeight: '700' },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  hindi: { fontSize: 16, lineHeight: 26 },
  eyebrowText: { fontSize: 13, lineHeight: 18, fontWeight: '600', letterSpacing: 0.2 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
});
