import { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import * as art from './botanicalArt';
import { hidden } from './hidden';

// Pen studies of tulsi, amla and turmeric as PNGs, for small inline art; `Sprig` draws the vector originals.
export const sprigs = {
  tulsi: require('../../../assets/botanicals/tulsi.png'),
  amla: require('../../../assets/botanicals/amla.png'),
  turmeric: require('../../../assets/botanicals/turmeric.png'),
};
export type SprigImage = keyof typeof sprigs;

// viewBox width and height, and the main outline's stroke width in viewBox units.
const sprigBox = {
  tulsi: [190, 226, 1.8],
  amla: [106, 96, 1.8],
  turmeric: [140, 128, 1.7],
  aloe: [170, 180, 1.8],
  ashwagandha: [172, 228, 1.8],
} as const;
export type Herb = keyof typeof sprigBox;

// Hand-placed pen art: absolutely positioned, slightly turned, usually bleeding off an edge or crossing a colour spot.
// Drawn as vectors so lines stay crisp, with the main outline held at `stroke` dp at any size: scaling a pen
// drawing down would otherwise thin its lines to a hairline. Never animated; out of the touch and accessibility trees.
export function Sprig({
  kind,
  width,
  color,
  opacity = 1,
  rotate = 0,
  stroke = 1.4,
  style,
}: {
  kind: Herb;
  width: number;
  color: string;
  opacity?: number;
  rotate?: number;
  stroke?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const [w, h, main] = sprigBox[kind];
  const weight = Math.max(1, stroke / ((main * width) / w));
  const xml = useMemo(
    () =>
      art[kind]
        .replace(/#234386/g, color)
        .replace(
          /stroke-width="([\d.]+)"/g,
          (_, value: string) => `stroke-width="${(Number(value) * weight).toFixed(2)}"`,
        ),
    [kind, color, weight],
  );
  return (
    <View
      {...hidden}
      style={[
        {
          position: 'absolute',
          width,
          height: (width * h) / w,
          opacity,
          transform: [{ rotate: `${rotate}deg` }],
        },
        style,
      ]}
    >
      <SvgXml xml={xml} width="100%" height="100%" />
    </View>
  );
}
