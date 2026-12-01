import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { isEvening } from '@/domain/calendar';
import type { LibraryRecipe } from '@/domain/library';
import { usePressMotion } from '@/motion';
import { radius, tint, usePalette } from '@/theme';
import { Blob, Copy, Eyebrow, Heading, Row } from '@/ui';

import { goalColor } from './goalStyle';
import { MixSwatch } from './MixSwatch';
import { EvidenceMeter, Facts } from './RecipeFacts';

// The featured recipe, large, at the top of the library.
export function MixOfTheDay({
  recipe,
  now,
  onPress,
}: {
  recipe: LibraryRecipe;
  now: Date;
  onPress: () => void;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.985);
  const evening = isEvening(now);
  const color = goalColor(t, recipe.goal);
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        {...events}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Mix of the day: ${recipe.name}`}
        style={[
          s.hero,
          {
            backgroundColor: t.surface,
            borderColor: t.dark ? t.line : 'transparent',
            boxShadow: t.shadow,
          },
        ]}
      >
        <View style={[s.art, { backgroundColor: tint(color, t.dark ? 0.12 : 0.2) }]}>
          <Blob
            color={color}
            size={260}
            variant={0}
            opacity={t.dark ? 0.22 : 0.45}
            style={{ left: -60, top: -70 }}
          />
          <Blob
            color={t.sage}
            size={150}
            variant={2}
            opacity={t.dark ? 0.18 : 0.4}
            style={{ right: -40, bottom: -50 }}
          />
          <MixSwatch recipe={recipe} size={164} />
        </View>
        <View style={s.body}>
          <Eyebrow
            hindi={evening ? 'आज शाम' : 'आज'}
            label={evening ? 'Mix for this evening' : 'Mix of the day'}
          />
          <Heading size="lg">{recipe.name}</Heading>
          {!!recipe.summary && <Copy muted>{recipe.summary}</Copy>}
          <Row style={{ marginTop: 4 }}>
            <Facts recipe={recipe} />
            <EvidenceMeter grade={recipe.grade} />
          </Row>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: radius.card, borderWidth: 1, overflow: 'hidden' },
  art: { height: 208, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  body: { padding: 20, gap: 6 },
});
