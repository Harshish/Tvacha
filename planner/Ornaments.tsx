import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { tint, usePalette } from './brand';
import { Icon, type IconName } from './Icons';

const hidden = { 'aria-hidden': true, accessible: false, pointerEvents: 'none' } as const;

const blobs = [
  'M43.4,-58.5C55.6,-50.9,64.4,-37.6,69.4,-22.8C74.4,-8,75.7,8.3,70.4,22.2C65.1,36.1,53.2,47.6,39.6,56.4C26,65.2,10.6,71.3,-5.4,72.4C-21.4,73.5,-38.1,69.6,-50.2,59.7C-62.3,49.8,-69.9,33.9,-72.5,17.4C-75.1,0.9,-72.7,-16.2,-64.5,-29.6C-56.3,-43,-42.3,-52.7,-28.2,-59.6C-14.1,-66.5,0.1,-70.6,14.2,-69.3C28.3,-68,31.2,-66.1,43.4,-58.5Z',
  'M38.9,-49.1C51.6,-43.5,63.6,-33.2,69.1,-19.6C74.6,-6,73.6,10.9,66.4,24.2C59.2,37.5,45.8,47.2,31.6,54.9C17.4,62.6,2.4,68.3,-13.6,67.5C-29.6,66.7,-46.6,59.4,-57.6,46.8C-68.6,34.2,-73.6,16.4,-72.3,-0.6C-71,-17.6,-63.4,-33.8,-51.3,-39.9C-39.2,-46,-22.6,-42,-7.5,-45.1C7.6,-48.2,26.2,-54.7,38.9,-49.1Z',
  'M47.1,-55.2C59.6,-45.7,67,-29.3,70.2,-12.2C73.4,4.9,72.4,22.7,63.6,35.6C54.8,48.5,38.2,56.5,21.4,61.5C4.6,66.5,-12.4,68.5,-27.6,63.3C-42.8,58.1,-56.2,45.7,-63.9,30.4C-71.6,15.1,-73.6,-3.1,-68.2,-18.5C-62.8,-33.9,-50,-46.5,-35.7,-55.6C-21.4,-64.7,-5.6,-70.3,9.4,-69.6C24.4,-68.9,34.6,-64.7,47.1,-55.2Z',
];

// Solid single-colour shape. Absolutely positioned; place it with `style`.
export function Blob({ color, size, variant = 0, opacity = 1, style }: {
  color: string; size: number; variant?: 0 | 1 | 2; opacity?: number; style?: StyleProp<ViewStyle>;
}) {
  return <View {...hidden} style={[{ position: 'absolute', width: size, height: size }, style]}>
    <Svg width={size} height={size} viewBox="0 0 200 200"><G transform="translate(100 100)">
      <Path d={blobs[variant]} fill={color} fillOpacity={opacity} /></G></Svg>
  </View>;
}

// Wave edge between two full-width sections. `color` is the section the wave belongs to.
export function Wave({ color, flip, height = 36 }: { color: string; flip?: boolean; height?: number }) {
  return <View {...hidden} style={{ height, width: '100%', transform: flip ? [{ scaleY: -1 }] : undefined }}>
    <Svg width="100%" height={height} viewBox="0 0 1440 80" preserveAspectRatio="none">
      <Path d="M0 48C180 16 360 4 600 28s420 56 600 36 240-40 240-40V80H0z" fill={color} />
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
