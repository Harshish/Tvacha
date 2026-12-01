import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import type { LibraryRecipe } from '@/domain/library';
import { colors, usePalette, white } from '@/theme';
import { hidden } from '@/ui';

import { at, paste, pt, swatch } from './swatchArt';

// The recipe's bowl, drawn from its ingredients. Decorative.
export function MixSwatch({ recipe, size }: { recipe: LibraryRecipe; size: number }) {
  const t = usePalette();
  const art = swatch(recipe);
  return (
    <View {...hidden} style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Ellipse cx={52} cy={55} rx={45} ry={43} fill={t.ink} fillOpacity={t.dark ? 0.25 : 0.07} />
        <Path
          d={art.rim}
          fill={t.surface}
          stroke={t.ink}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        <Circle
          cx={50}
          cy={50}
          r={41}
          fill="none"
          stroke={t.ink}
          strokeOpacity={0.3}
          strokeWidth={0.7}
        />
        {art.wedges.map(w =>
          w.d ? (
            <Path key={w.item.id} d={w.d} fill={w.color} />
          ) : (
            <Circle key={w.item.id} cx={50} cy={50} r={paste} fill={w.color} />
          ),
        )}
        <G>
          {art.specks.map((speck, i) => (
            <Circle key={i} cx={speck.x} cy={speck.y} r={speck.r} fill={speck.color} />
          ))}
        </G>
        <Path
          d={art.stir}
          fill="none"
          stroke={t.dark ? '#152235' : colors['deep-indigo']}
          strokeOpacity={0.45}
          strokeWidth={0.9}
          strokeLinecap="round"
        />
        <Path
          d={`M${pt(at(32, 3.55))}A32 32 0 0 1 ${pt(at(32, 4.3))}`}
          fill="none"
          stroke={white}
          strokeOpacity={0.55}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <Circle cx={50} cy={50} r={2.2} fill={t.gold} />
      </Svg>
    </View>
  );
}
