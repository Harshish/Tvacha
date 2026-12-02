import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { hidden } from './hidden';

// A quiet, stationary curve joins sections without competing with Mor's motion.
export function Wave({
  color,
  flip,
  height = 28,
}: {
  color: string;
  flip?: boolean;
  height?: number;
}) {
  return (
    <View
      {...hidden}
      style={[
        { height, width: '100%', transform: flip ? [{ scaleY: -1 }] : undefined },
        flip ? { marginTop: -1 } : { marginBottom: -1 },
      ]}
    >
      <Svg width="100%" height={height} viewBox="0 0 1200 40" preserveAspectRatio="none">
        <Path d="M0 16 C200 2 360 2 600 14 S1000 26 1200 10 V40 H0 Z" fill={color} />
      </Svg>
    </View>
  );
}
