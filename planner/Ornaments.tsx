import { useMemo } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop, SvgXml } from 'react-native-svg';
import * as art from './botanicalArt';
import { tint, usePalette } from './brand';
import { Icon, type IconName } from './Icons';
import { useDrift, useFlow } from './motion';

// Decoration: hidden from screen readers and touches.
export const hidden = { 'aria-hidden': true, accessible: false, importantForAccessibility: 'no-hide-descendants', pointerEvents: 'none' } as const;

const blobs = [
  'M43.4,-58.5C55.6,-50.9,64.4,-37.6,69.4,-22.8C74.4,-8,75.7,8.3,70.4,22.2C65.1,36.1,53.2,47.6,39.6,56.4C26,65.2,10.6,71.3,-5.4,72.4C-21.4,73.5,-38.1,69.6,-50.2,59.7C-62.3,49.8,-69.9,33.9,-72.5,17.4C-75.1,0.9,-72.7,-16.2,-64.5,-29.6C-56.3,-43,-42.3,-52.7,-28.2,-59.6C-14.1,-66.5,0.1,-70.6,14.2,-69.3C28.3,-68,31.2,-66.1,43.4,-58.5Z',
  'M38.9,-49.1C51.6,-43.5,63.6,-33.2,69.1,-19.6C74.6,-6,73.6,10.9,66.4,24.2C59.2,37.5,45.8,47.2,31.6,54.9C17.4,62.6,2.4,68.3,-13.6,67.5C-29.6,66.7,-46.6,59.4,-57.6,46.8C-68.6,34.2,-73.6,16.4,-72.3,-0.6C-71,-17.6,-64,-38,-52,-48C-40,-58,-24,-60,-7.5,-58C9,-56,26.2,-54.7,38.9,-49.1Z',
  'M47.1,-55.2C59.6,-45.7,67,-29.3,70.2,-12.2C73.4,4.9,72.4,22.7,63.6,35.6C54.8,48.5,38.2,56.5,21.4,61.5C4.6,66.5,-12.4,68.5,-27.6,63.3C-42.8,58.1,-56.2,45.7,-63.9,30.4C-71.6,15.1,-73.6,-3.1,-68.2,-18.5C-62.8,-33.9,-50,-46.5,-35.7,-55.6C-21.4,-64.7,-5.6,-70.3,9.4,-69.6C24.4,-68.9,34.6,-64.7,47.1,-55.2Z',
];

// Small solid single-colour shape for spot illustrations (empty states). Absolutely positioned; place it with `style`.
export function Blob({ color, size, variant = 0, opacity = 1, style }: {
  color: string; size: number; variant?: 0 | 1 | 2; opacity?: number; style?: StyleProp<ViewStyle>;
}) {
  return <View {...hidden} style={[{ position: 'absolute', width: size, height: size }, style]}>
    <Svg width={size} height={size} viewBox="0 0 200 200"><G transform="translate(100 100)">
      <Path d={blobs[variant]} fill={color} fillOpacity={opacity} /></G></Svg>
  </View>;
}

// Cosine half-waves as cubic Béziers: from crest to trough over `h`, controls 0.3642·h in from each end.
const k = 0.3642;
type Point = [number, number];
const crests = (from: number, to: number, h: number, mid: number, amp: number, phase = 0): Point[] => {
  const points: Point[] = [];
  for (let i = 0, x = from - phase; x <= to + h; i++, x += h) points.push([x, mid + (i % 2 ? amp : -amp)]);
  return points;
};
// Path commands through the points left to right, or right to left.
const forward = (p: Point[], h: number) => p.slice(1).map(([x, y], i) => `C${p[i][0] + k * h} ${p[i][1]} ${x - k * h} ${y} ${x} ${y}`).join('');
const backward = (p: Point[], h: number) => p.slice(0, -1).reverse()
  .map(([x, y], i) => { const [px, py] = p[p.length - 1 - i]; return `C${px - k * h} ${py} ${x + k * h} ${y} ${x} ${y}`; }).join('');
const swayRoom = 6;

// A flowing ribbon of colour: a band with wavy edges (the lower edge out of phase, so it swells and thins) that
// streams along its length and sways a little. Lay it across a corner or along a section edge so both ends run
// off-screen. Positioned by `style` (its box is `length` wide, `thickness + 2·amplitude` tall), turned by `angle`.
export function Ribbon({ color, opacity = 1, length, thickness, amplitude = thickness * 0.3, wavelength = 260, angle = 0, period = 14000,
  reverse, seed = 0, style }: {
  color: string; opacity?: number; length: number; thickness: number; amplitude?: number; wavelength?: number; angle?: number;
  period?: number; reverse?: boolean; seed?: number; style?: StyleProp<ViewStyle>;
}) {
  const flow = useFlow(period);
  const sway = useDrift(seed);
  const h = wavelength / 2;
  const height = thickness + amplitude * 2 + 4;
  const span = length + wavelength;
  const d = useMemo(() => {
    const top = crests(0, span, h, amplitude + 2, amplitude);
    const bottom = crests(0, span, h, amplitude + 2 + thickness, amplitude * 0.55, h / 2);
    return `M${top[0][0]} ${top[0][1]}${forward(top, h)}L${bottom[bottom.length - 1][0]} ${bottom[bottom.length - 1][1]}${backward(bottom, h)}Z`;
  }, [span, h, amplitude, thickness]);
  return <View {...hidden} style={[{ position: 'absolute', width: length, height: height + swayRoom * 2, overflow: 'hidden',
    transform: [{ rotate: `${angle}deg` }] }, style]}>
    <Animated.View style={{ width: span, height, marginTop: swayRoom, transform: [
      { translateX: flow.interpolate({ inputRange: [0, 1], outputRange: reverse ? [-wavelength, 0] : [0, -wavelength] }) },
      { translateY: sway.interpolate({ inputRange: [0, 1], outputRange: [0, seed % 2 ? swayRoom : -swayRoom] }) },
    ] }}>
      <Svg width={span} height={height}><Path d={d} fill={color} fillOpacity={opacity} /></Svg>
    </Animated.View>
  </View>;
}

// Pen studies of tulsi, amla and turmeric. PNGs for small inline art; `Sprig` draws the vector originals.
export const sprigs = {
  tulsi: require('./assets/botanicals/tulsi.png'), amla: require('./assets/botanicals/amla.png'), turmeric: require('./assets/botanicals/turmeric.png'),
};
// viewBox width and height, and the main outline's stroke width in viewBox units.
const sprigBox = {
  tulsi: [190, 226, 1.8], amla: [106, 96, 1.8], turmeric: [140, 128, 1.7], aloe: [170, 180, 1.8], ashwagandha: [172, 228, 1.8],
} as const;
export type Herb = keyof typeof sprigBox;

// Hand-placed pen art: absolutely positioned, slightly turned, usually bleeding off an edge or crossing a colour spot.
// Drawn as vectors so lines stay crisp, with the main outline held at `stroke` dp at any size: scaling a pen
// drawing down would otherwise thin its lines to a hairline. Never animated; out of the touch and accessibility trees.
export function Sprig({ kind, width, color, opacity = 1, rotate = 0, stroke = 1.4, style }: {
  kind: Herb; width: number; color: string; opacity?: number; rotate?: number; stroke?: number; style?: StyleProp<ViewStyle>;
}) {
  const [w, h, main] = sprigBox[kind];
  const weight = Math.max(1, stroke / (main * width / w));
  const xml = useMemo(() => art[kind].replace(/#234386/g, color)
    .replace(/stroke-width="([\d.]+)"/g, (_, value: string) => `stroke-width="${(Number(value) * weight).toFixed(2)}"`), [kind, color, weight]);
  return <View {...hidden} style={[{ position: 'absolute', width, height: width * h / w, opacity, transform: [{ rotate: `${rotate}deg` }] }, style]}>
    <SvgXml xml={xml} width="100%" height="100%" />
  </View>;
}

// Flowing wave edge between two full-width sections. `color` is the section the wave belongs to. The edge is
// periodic and streams sideways (`reverse` for the other way), so the section boundary is a living curve.
// It tucks 1 dp into its section: butting an SVG edge against a flat fill leaves an anti-aliased hairline seam.
export function Wave({ color, flip, height = 36, period = 24000, reverse }: {
  color: string; flip?: boolean; height?: number; period?: number; reverse?: boolean;
}) {
  const { width } = useWindowDimensions();
  const flow = useFlow(period);
  const wavelength = Math.max(320, Math.round(width * 0.8));
  const h = wavelength / 2;
  const span = width + wavelength;
  const d = useMemo(() => {
    const edge = crests(0, span, h, height * 0.55, height * 0.28);
    const end = edge[edge.length - 1][0];
    return `M0 ${edge[0][1]}${forward(edge, h)}L${end} ${height + 1}L0 ${height + 1}Z`;
  }, [span, h, height]);
  return <View {...hidden} style={[{ height, width: '100%', overflow: 'hidden', transform: flip ? [{ scaleY: -1 }] : undefined },
    flip ? { marginTop: -1 } : { marginBottom: -1 }]}>
    <Animated.View style={{ width: span, height, transform: [
      { translateX: flow.interpolate({ inputRange: [0, 1], outputRange: reverse ? [-wavelength, 0] : [0, -wavelength] }) }] }}>
      <Svg width={span} height={height}><Path d={d} fill={color} /></Svg>
    </Animated.View>
  </View>;
}

// Soft edge where a bar meets the content: `color` fading to clear over `height`, instead of a hard hairline.
// `toward` is the side that fades out ('down' sits under a top bar, 'up' sits over a bottom bar). `id` must be unique
// on the page, since web SVG gradient ids are global.
export function Feather({ id, color, opacity = 1, toward, height = 16, style }: {
  id: string; color: string; opacity?: number; toward: 'up' | 'down'; height?: number; style?: StyleProp<ViewStyle>;
}) {
  const down = toward === 'down';
  return <View {...hidden} style={[{ position: 'absolute', left: 0, right: 0, height }, down ? { bottom: -height } : { top: -height }, style]}>
    <Svg width="100%" height={height}>
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={color} stopOpacity={down ? opacity : 0} />
        <Stop offset="1" stopColor={color} stopOpacity={down ? 0 : opacity} />
      </LinearGradient></Defs>
      <Rect width="100%" height={height} fill={`url(#${id})`} />
    </Svg>
  </View>;
}

// Circular icon on a colour wash. `solid` marks the selected state.
export function IconBadge({ icon, color, size = 44, solid }: { icon: IconName; color: string; size?: number; solid?: boolean }) {
  const t = usePalette();
  return <View {...hidden} style={[s.badge, { width: size, height: size, borderRadius: size / 2,
    backgroundColor: solid ? t.ink : tint(color, t.wash + 0.12) }]}>
    <Icon name={icon} size={size * 0.48} color={solid ? t.onInk : t.ink} />
  </View>;
}

const s = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center' },
});
