import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { hidden } from './hidden';

const blobs = [
  'M43.4,-58.5C55.6,-50.9,64.4,-37.6,69.4,-22.8C74.4,-8,75.7,8.3,70.4,22.2C65.1,36.1,53.2,47.6,39.6,56.4C26,65.2,10.6,71.3,-5.4,72.4C-21.4,73.5,-38.1,69.6,-50.2,59.7C-62.3,49.8,-69.9,33.9,-72.5,17.4C-75.1,0.9,-72.7,-16.2,-64.5,-29.6C-56.3,-43,-42.3,-52.7,-28.2,-59.6C-14.1,-66.5,0.1,-70.6,14.2,-69.3C28.3,-68,31.2,-66.1,43.4,-58.5Z',
  'M38.9,-49.1C51.6,-43.5,63.6,-33.2,69.1,-19.6C74.6,-6,73.6,10.9,66.4,24.2C59.2,37.5,45.8,47.2,31.6,54.9C17.4,62.6,2.4,68.3,-13.6,67.5C-29.6,66.7,-46.6,59.4,-57.6,46.8C-68.6,34.2,-73.6,16.4,-72.3,-0.6C-71,-17.6,-64,-38,-52,-48C-40,-58,-24,-60,-7.5,-58C9,-56,26.2,-54.7,38.9,-49.1Z',
  'M47.1,-55.2C59.6,-45.7,67,-29.3,70.2,-12.2C73.4,4.9,72.4,22.7,63.6,35.6C54.8,48.5,38.2,56.5,21.4,61.5C4.6,66.5,-12.4,68.5,-27.6,63.3C-42.8,58.1,-56.2,45.7,-63.9,30.4C-71.6,15.1,-73.6,-3.1,-68.2,-18.5C-62.8,-33.9,-50,-46.5,-35.7,-55.6C-21.4,-64.7,-5.6,-70.3,9.4,-69.6C24.4,-68.9,34.6,-64.7,47.1,-55.2Z',
];

export type BlobVariant = 0 | 1 | 2;

// Small solid single-colour shape for spot illustrations (empty states). Absolutely positioned; place it with `style`.
export function Blob({
  color,
  size,
  variant = 0,
  opacity = 1,
  style,
}: {
  color: string;
  size: number;
  variant?: BlobVariant;
  opacity?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View {...hidden} style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 200 200">
        <G transform="translate(100 100)">
          <Path d={blobs[variant]} fill={color} fillOpacity={opacity} />
        </G>
      </Svg>
    </View>
  );
}
