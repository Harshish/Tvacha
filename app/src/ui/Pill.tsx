import { StyleSheet, Text, View } from 'react-native';

import { radius, tint, usePalette } from '@/theme';

import { Icon, type IconName } from './Icon';

const tones = {
  done: 'sage',
  skipped: 'sand',
  planned: 'sky',
  personal: 'sand',
  reviewed: 'sage',
} as const;
export type PillTone = keyof typeof tones;

// Small status tag. Always carries text, never colour alone.
export function Pill({ label, tone, icon }: { label: string; tone: PillTone; icon?: IconName }) {
  const t = usePalette();
  return (
    <View style={[s.pill, { backgroundColor: tint(t[tones[tone]], t.wash + 0.15) }]}>
      {icon && <Icon name={icon} size={13} color={t.ink} strokeWidth={2} />}
      <Text style={[s.text, { color: t.ink }]}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  text: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
});
