import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { usePalette } from '@/theme';

import { hidden } from './hidden';

// The S bends near the golden section of the viewBox width.
const innerEdge = 'M108 -40 C90 196 352 138 420 398';

export function HeroDecor({ wide }: { wide: boolean }) {
  const t = usePalette();
  const wash = `ribbon${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View
      {...hidden}
      style={{
        position: 'absolute',
        top: -22,
        right: wide ? -40 : -49,
        width: wide ? 440 : 280,
        aspectRatio: 1,
      }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 400 400">
        <Defs>
          <LinearGradient id={wash} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={t.accent} stopOpacity={0.04} />
            <Stop offset="62%" stopColor={t.accent} stopOpacity={t.dark ? 0.18 : 0.13} />
            <Stop offset="100%" stopColor={t.accent} stopOpacity={0.045} />
          </LinearGradient>
        </Defs>
        <Path d={`${innerEdge} L434 398 C371 106 131 168 136 -40 Z`} fill={`url(#${wash})`} />
        <Path
          d={innerEdge}
          fill="none"
          stroke={t.gold}
          strokeWidth={1}
          strokeOpacity={t.dark ? 0.28 : 0.42}
        />
      </Svg>
    </View>
  );
}
