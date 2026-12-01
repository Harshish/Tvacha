import { StyleSheet, Text, View } from 'react-native';

import {
  grades,
  missingIngredients,
  times,
  type EvidenceGrade,
  type LibraryRecipe,
  type PantryId,
} from '@/domain/library';
import { radius, tint, usePalette } from '@/theme';
import { hidden, Icon, Pill, type IconName } from '@/ui';

import { timeIcon } from './goalStyle';

// Small marks that describe a Tvacha recipe.

// An ingredient's colour as a dot.
export function Dot({ color, size = 12, ring }: { color: string; size?: number; ring?: string }) {
  const t = usePalette();
  return (
    <View
      {...hidden}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        borderWidth: 1,
        borderColor: ring ?? tint(t.ink, 0.35),
      }}
    />
  );
}

// Strength of evidence as three bars and a label.
export function EvidenceMeter({ grade }: { grade: EvidenceGrade }) {
  const t = usePalette();
  const { label, level } = grades[grade];
  return (
    <View style={s.meter} accessible accessibilityLabel={`Evidence: ${label}, ${level} of 3`}>
      <View {...hidden} style={{ flexDirection: 'row', gap: 3 }}>
        {[1, 2, 3].map(n => (
          <View
            key={n}
            style={[
              s.meterBar,
              { backgroundColor: n <= level ? t.ink : tint(t.sand, t.dark ? 0.35 : 0.55) },
            ]}
          />
        ))}
      </View>
      <Text style={[s.meterText, { color: t.ink }]}>{label}</Text>
    </View>
  );
}

// How many of its ingredients you still need, once you have said what is in your kitchen.
export function Readiness({ recipe, have }: { recipe: LibraryRecipe; have: Set<PantryId> }) {
  if (!have.size) return null;
  const left = missingIngredients(recipe, have);
  return (
    <Pill
      tone={left ? 'skipped' : 'done'}
      icon={left ? 'basket' : 'check'}
      label={left ? `Need ${left} more` : 'Ready to make'}
    />
  );
}

// Leave-on time and time of day. `compact` (cards) keeps the time of day as its icon alone, read out in full.
export function Facts({ recipe, compact }: { recipe: LibraryRecipe; compact?: boolean }) {
  const t = usePalette();
  return (
    <View
      style={s.facts}
      accessible
      accessibilityLabel={`${recipe.leaveOnMinutes} minutes, ${times[recipe.timeOfDay]}`}
    >
      <Icon name="clock" size={14} color={t.muted} />
      <Text style={[s.fact, { color: t.muted }]}>{recipe.leaveOnMinutes} min</Text>
      <Icon name={timeIcon(recipe.timeOfDay)} size={14} color={t.muted} />
      {!compact && <Text style={[s.fact, { color: t.muted }]}>{times[recipe.timeOfDay]}</Text>}
    </View>
  );
}

// A labelled figure in a tile, such as "10 min · Leave on".
export function Stat({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  const t = usePalette();
  return (
    <View
      style={[s.stat, { backgroundColor: t.fill }]}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <Icon name={icon} size={18} color={t.ink} />
      <Text style={[s.statValue, { color: t.ink }]}>{value}</Text>
      <Text style={[s.statLabel, { color: t.muted }]}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  facts: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  fact: { fontSize: 13, lineHeight: 18, marginRight: 6 },
  meter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meterBar: { width: 16, height: 6, borderRadius: 3 },
  meterText: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: radius.lg,
  },
  statValue: { fontSize: 15, lineHeight: 20, fontWeight: '700', textAlign: 'center' },
  statLabel: { fontSize: 12, lineHeight: 16, textAlign: 'center' },
});
