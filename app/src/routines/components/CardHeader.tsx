import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { tint, usePalette } from '@/theme';
import { GlyphBadge, type GlyphName } from '@/ui';

// A card's opening line: an illustration, its title and a short note, with an optional summary on the right.
export function CardHeader({
  glyph,
  title,
  detail,
  children,
}: {
  glyph: GlyphName;
  title: string;
  detail?: string;
  children?: ReactNode;
}) {
  const t = usePalette();
  return (
    <View style={s.header}>
      <GlyphBadge name={glyph} size={52} glyph={34} radius={18} />
      <View style={s.text}>
        <Text accessibilityRole="header" style={[s.title, { color: t.ink }]}>
          {title}
        </Text>
        {!!detail && <Text style={[s.detail, { color: t.muted }]}>{detail}</Text>}
      </View>
      {children}
    </View>
  );
}

// A small rounded summary beside a card's title, such as "4 steps · 20 min".
export function SummaryPill({ children, label }: { children: ReactNode; label?: string }) {
  const t = usePalette();
  return (
    <View
      accessible={!!label}
      accessibilityLabel={label}
      style={[s.pill, { backgroundColor: tint(t.accent, t.dark ? 0.18 : 0.1) }]}
    >
      {children}
    </View>
  );
}

export function PillText({ children, muted }: { children: ReactNode; muted?: boolean }) {
  const t = usePalette();
  return <Text style={[s.pillText, { color: muted ? t.muted : t.accentText }]}>{children}</Text>;
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  text: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontSize: 20, lineHeight: 26, fontWeight: '700', letterSpacing: -0.3 },
  detail: { fontSize: 14, lineHeight: 20 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 16,
  },
  pillText: { fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
