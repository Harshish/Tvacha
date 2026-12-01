import type { ReactNode } from 'react';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import {
  markBase,
  markBud,
  markFold,
  markHead,
  markHeight,
  markLeft,
  markRight,
} from './logoPaths';

export type Layer = Animated.WithAnimatedValue<StyleProp<ViewStyle>>;

// Pivots as percentages of the 55 x markHeight box: leaves turn on the base point, the bud grows from its own foot.
const base = `50% ${((markBase.y / markHeight) * 100).toFixed(2)}%`;
const budFoot = `50% ${((31 / markHeight) * 100).toFixed(2)}%`;

// The mark as four stacked layers so each part can move on the native driver.
export function MarkLayers({
  unit,
  ink,
  gold,
  fold = true,
  left,
  right,
  bud,
  head,
}: {
  unit: number;
  ink: string;
  gold: string;
  fold?: boolean;
  left?: Layer;
  right?: Layer;
  bud?: Layer;
  head?: Layer;
}) {
  const w = 55 * unit;
  const h = markHeight * unit;
  const layer = (style: Layer | undefined, art: ReactNode) => (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Svg width={w} height={h} viewBox={`0 0 55 ${markHeight}`}>
        {art}
      </Svg>
    </Animated.View>
  );
  return (
    <View
      style={{ width: w, height: h }}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {layer(
        [{ transformOrigin: base }, left],
        <Path d={fold ? markLeft + markFold : markLeft} fill={ink} fillRule="evenodd" />,
      )}
      {layer([{ transformOrigin: base }, right], <Path d={markRight} fill={ink} />)}
      {layer([{ transformOrigin: budFoot }, bud], <Path d={markBud} fill={ink} />)}
      {layer(head, <Circle cx={markHead.cx} cy={markHead.cy} r={markHead.r} fill={gold} />)}
    </View>
  );
}
