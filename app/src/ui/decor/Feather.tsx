import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { hidden } from './hidden';

// Soft edge where a bar meets the content: `color` fading to clear over `height`, instead of a hard hairline.
// `toward` is the side that fades out ('down' sits under a top bar, 'up' sits over a bottom bar). `id` must be unique
// on the page, since web SVG gradient ids are global.
export function Feather({
  id,
  color,
  opacity = 1,
  toward,
  height = 16,
  style,
}: {
  id: string;
  color: string;
  opacity?: number;
  toward: 'up' | 'down';
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const down = toward === 'down';
  return (
    <View
      {...hidden}
      style={[
        { position: 'absolute', left: 0, right: 0, height },
        down ? { bottom: -height } : { top: -height },
        style,
      ]}
    >
      <Svg width="100%" height={height}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={down ? opacity : 0} />
            <Stop offset="1" stopColor={color} stopOpacity={down ? 0 : opacity} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height={height} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
