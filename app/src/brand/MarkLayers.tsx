import type { ReactNode } from 'react';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { crown, peacock, peacockAspect, peacockViewBox, tailFoot } from './peacockPaths';

export type Layer = Animated.WithAnimatedValue<StyleProp<ViewStyle>>;
export type PeacockPart = 'body' | 'tall' | 'mid' | 'low' | 'crest' | 'gold';
export type PeacockLayers = Partial<Record<PeacockPart, Layer>>;

// The peacock as six stacked layers so each part can move on the native driver: the body (with its eye), the three
// tail feathers, which turn on the tail's foot, and the crest, which turns on the crown with its gold drop last.
export function MarkLayers({
  height,
  ink,
  gold,
  layers = {},
}: {
  height: number;
  ink: string;
  gold: string;
  layers?: PeacockLayers;
}) {
  const width = height * peacockAspect;
  const layer = (origin: string | undefined, style: Layer | undefined, art: ReactNode) => (
    <Animated.View style={[StyleSheet.absoluteFill, origin && { transformOrigin: origin }, style]}>
      <Svg width={width} height={height} viewBox={peacockViewBox}>
        {art}
      </Svg>
    </Animated.View>
  );
  return (
    <View
      style={{ width, height }}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {layer(
        undefined,
        layers.body,
        <>
          <Path d={peacock.body} fill={ink} />
          <Path d={peacock.eye} fill={ink} />
        </>,
      )}
      {layer(tailFoot, layers.tall, <Path d={peacock.featherTall} fill={ink} />)}
      {layer(tailFoot, layers.mid, <Path d={peacock.featherMid} fill={ink} />)}
      {layer(tailFoot, layers.low, <Path d={peacock.featherLow} fill={ink} />)}
      {layer(
        crown,
        layers.crest,
        <>
          <Path d={peacock.crestLeft} fill={ink} />
          <Path d={peacock.crestCentre} fill={ink} />
        </>,
      )}
      {layer(crown, layers.gold, <Path d={peacock.crestGold} fill={gold} />)}
    </View>
  );
}
