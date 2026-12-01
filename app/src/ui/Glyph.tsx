import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { tint, usePalette, type Theme } from '@/theme';

import { hidden } from './decor/hidden';
import { glyphArt, type GlyphArt, type GlyphName, type GlyphTone } from './glyphArt';

export type { GlyphName, GlyphTone };

export const toneColor = (t: Theme, tone: GlyphTone) =>
  ({ gold: t.gold, sage: t.sage, sky: t.sky, accent: t.accent, sand: t.sand })[tone];

export const glyphTone = (name: GlyphName): GlyphTone => (glyphArt[name] as GlyphArt).tone;

// A small duotone illustration. On light paper: indigo line art over a warm colour blob. On dark: the line art
// takes the glyph's own colour over a faint blob of it, so each picture keeps its hue. Decorative: name things
// in text.
export function Glyph({
  name,
  size = 32,
  tone,
}: {
  name: GlyphName;
  size?: number;
  tone?: GlyphTone;
}) {
  const t = usePalette();
  const art: GlyphArt = glyphArt[name];
  const color = toneColor(t, tone ?? art.tone);
  return (
    <Svg {...hidden} width={size} height={size} viewBox="0 0 32 32">
      <Path d={art.wash} fill={color} fillOpacity={t.dark ? 0.24 : 0.5} />
      <G
        fill="none"
        stroke={t.dark ? color : t.ink}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {art.line.map(d => (
          <Path key={d} d={d} />
        ))}
        {art.dots && <Path d={art.dots} strokeWidth={2.6} />}
      </G>
    </Svg>
  );
}

// A glyph on a rounded tile in its own colour.
export function GlyphBadge({
  name,
  size,
  glyph = Math.round(size * 0.66),
  radius = Math.round(size * 0.35),
}: {
  name: GlyphName;
  size: number;
  glyph?: number;
  radius?: number;
}) {
  const t = usePalette();
  const color = toneColor(t, glyphTone(name));
  return (
    <View
      {...hidden}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        alignItems: 'center',
        justifyContent: 'center',
        // On dark, a neutral tile with a rim of the glyph's colour: a faint fill of gold reads as olive.
        backgroundColor: t.dark ? tint(t.ink, 0.07) : tint(color, 0.22),
        borderWidth: t.dark ? 1.5 : 0,
        borderColor: tint(color, 0.4),
      }}
    >
      <Glyph name={name} size={glyph} />
    </View>
  );
}
