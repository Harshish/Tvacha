import { useMemo } from 'react';
import { Animated, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useFlow } from '@/motion';

import { hidden } from './hidden';
import { crests, forward } from './waveGeometry';

// Flowing wave edge between two full-width sections. `color` is the section the wave belongs to. The edge is
// periodic and streams sideways (`reverse` for the other way), so the section boundary is a living curve.
// It tucks 1 dp into its section: butting an SVG edge against a flat fill leaves an anti-aliased hairline seam.
export function Wave({
  color,
  flip,
  height = 36,
  period = 24000,
  reverse,
}: {
  color: string;
  flip?: boolean;
  height?: number;
  period?: number;
  reverse?: boolean;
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
  return (
    <View
      {...hidden}
      style={[
        {
          height,
          width: '100%',
          overflow: 'hidden',
          transform: flip ? [{ scaleY: -1 }] : undefined,
        },
        flip ? { marginTop: -1 } : { marginBottom: -1 },
      ]}
    >
      <Animated.View
        style={{
          width: span,
          height,
          transform: [
            {
              translateX: flow.interpolate({
                inputRange: [0, 1],
                outputRange: reverse ? [-wavelength, 0] : [0, -wavelength],
              }),
            },
          ],
        }}
      >
        <Svg width={span} height={height}>
          <Path d={d} fill={color} />
        </Svg>
      </Animated.View>
    </View>
  );
}
