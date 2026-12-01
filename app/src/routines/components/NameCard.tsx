import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, tint, useHandwriting, usePalette } from '@/theme';
import { Glyph, GlyphBadge, type GlyphName, type PressState } from '@/ui';

const ideas: [string, GlyphName][] = [
  ['Morning glow', 'sunrise'],
  ['Evening calm', 'moon'],
  ['Weekly mask', 'mask'],
];

// The routine's name, written like a journal heading, beside a picture of when it happens.
// A new, unnamed routine offers a few names to start from.
export function NameCard({
  name,
  glyph,
  onChange,
  suggest,
}: {
  name: string;
  glyph: GlyphName;
  onChange: (name: string) => void;
  suggest?: boolean;
}) {
  const t = usePalette();
  const handwriting = useHandwriting();
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.root}>
      <View style={s.row}>
        <GlyphBadge name={glyph} size={68} glyph={46} radius={24} />
        <View style={s.field}>
          <Text style={[s.label, { color: t.muted }]}>Routine name</Text>
          <TextInput
            accessibilityLabel="Name"
            value={name}
            onChangeText={onChange}
            placeholder="Morning glow"
            placeholderTextColor={tint(t.ink, 0.32)}
            maxLength={60}
            returnKeyType="done"
            selectionColor={colors['sky-blue']}
            keyboardAppearance={t.dark ? 'dark' : 'light'}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={[
              s.input,
              handwriting,
              { color: t.ink, borderBottomColor: focused ? t.sky : tint(t.ink, 0.14) },
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
            ]}
          />
        </View>
      </View>
      {suggest && !name.trim() && (
        <View style={s.ideas}>
          {ideas.map(([idea, art]) => (
            <Pressable
              key={idea}
              accessibilityRole="button"
              accessibilityLabel={`Name it ${idea}`}
              onPress={() => onChange(idea)}
              style={({ pressed, hovered }: PressState) => [
                s.idea,
                { backgroundColor: pressed || hovered ? tint(t.sky, 0.2) : t.fill },
              ]}
            >
              <Glyph name={art} size={22} />
              <Text style={[s.ideaText, { color: t.ink }]}>{idea}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  field: { flex: 1, minWidth: 0, gap: 2 },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  input: {
    fontSize: 28,
    lineHeight: 38,
    height: 44,
    paddingVertical: 0,
    paddingHorizontal: 0,
    borderBottomWidth: 1.5,
  },
  ideas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  idea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingLeft: 8,
    paddingRight: 14,
    borderRadius: 18,
  },
  ideaText: { fontSize: 13, fontWeight: '600' },
});
