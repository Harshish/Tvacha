import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { colors, usePalette } from '@/theme';

import { FeatherMark } from './FeatherMark';
import { appName } from './identity';
import { markHeight, wordGlyphs, wordWidth } from './logoPaths';

export type LogoTone = 'ink' | 'reverse';

// The feather mark keeps its colours in either theme; only the handwritten wordmark reverses.
export function Logo({
  height = 34,
  mark = false,
  tone = 'ink',
  busy = false,
}: {
  height?: number;
  mark?: boolean;
  tone?: LogoTone;
  busy?: boolean;
}) {
  const t = usePalette();
  const ink = tone === 'reverse' ? colors['cream-paper'] : t.ink;
  const unit = height / markHeight;
  const gap = 5;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={busy ? `${appName}, saving` : appName}
      aria-busy={busy}
      style={{ flexDirection: 'row', alignItems: 'center' }}
    >
      <FeatherMark size={height} breathe={busy} />
      {!mark && (
        <Svg
          width={(wordWidth + gap) * unit}
          height={height}
          viewBox={`0 0 ${wordWidth + gap} ${markHeight}`}
          aria-hidden
        >
          <G fill={ink} transform={`translate(${gap} 0)`}>
            {wordGlyphs.map((d, i) => (
              <Path key={i} d={d} />
            ))}
          </G>
        </Svg>
      )}
    </View>
  );
}
