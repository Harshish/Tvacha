import { useMemo } from 'react';
import { Animated, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useDrift, useFlow } from '@/motion';

import { hidden } from './hidden';
import { backward, crests, forward } from './waveGeometry';

const swayRoom = 6;

// Ribbon box height for a given thickness and amplitude.
export const ribbonBox = (thickness: number, amplitude: number) => thickness + amplitude * 2 + 16;

// Places a ribbon so its centre sits `fromRight` in from its parent's right edge (negative: beyond it) and at `y`.
export const atRight = (
  length: number,
  thickness: number,
  amplitude: number,
  fromRight: number,
  y: number,
) => ({
  right: fromRight - length / 2,
  top: y - ribbonBox(thickness, amplitude) / 2,
});

// A flowing ribbon of colour: a band with wavy edges (the lower edge out of phase, so it swells and thins) that
// streams along its length and sways a little. Lay it across a corner or along a section edge so both ends run
// off-screen. Positioned by `style` (its box is `length` wide, `thickness + 2·amplitude` tall), turned by `angle`.
export function Ribbon({
  color,
  opacity = 1,
  length,
  thickness,
  amplitude = thickness * 0.3,
  wavelength = 260,
  angle = 0,
  period = 14000,
  reverse,
  seed = 0,
  style,
}: {
  color: string;
  opacity?: number;
  length: number;
  thickness: number;
  amplitude?: number;
  wavelength?: number;
  angle?: number;
  period?: number;
  reverse?: boolean;
  seed?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const flow = useFlow(period);
  const sway = useDrift(seed);
  const h = wavelength / 2;
  const height = thickness + amplitude * 2 + 4;
  const span = length + wavelength;
  const d = useMemo(() => {
    const top = crests(0, span, h, amplitude + 2, amplitude);
    const bottom = crests(0, span, h, amplitude + 2 + thickness, amplitude * 0.55, h / 2);
    const last = bottom[bottom.length - 1];
    return `M${top[0][0]} ${top[0][1]}${forward(top, h)}L${last[0]} ${last[1]}${backward(bottom, h)}Z`;
  }, [span, h, amplitude, thickness]);
  return (
    <View
      {...hidden}
      style={[
        {
          position: 'absolute',
          width: length,
          height: height + swayRoom * 2,
          overflow: 'hidden',
          transform: [{ rotate: `${angle}deg` }],
        },
        style,
      ]}
    >
      <Animated.View
        style={{
          width: span,
          height,
          marginTop: swayRoom,
          transform: [
            {
              translateX: flow.interpolate({
                inputRange: [0, 1],
                outputRange: reverse ? [-wavelength, 0] : [0, -wavelength],
              }),
            },
            {
              translateY: sway.interpolate({
                inputRange: [0, 1],
                outputRange: [0, seed % 2 ? swayRoom : -swayRoom],
              }),
            },
          ],
        }}
      >
        <Svg width={span} height={height}>
          <Path d={d} fill={color} fillOpacity={opacity} />
        </Svg>
      </Animated.View>
    </View>
  );
}
