import { View } from 'react-native';
import Svg from 'react-native-svg';

import { useMotionEnabled } from '@/motion';

import { breathingLayers, useBreath } from './breath';
import { appName } from './identity';
import { peacockWidth, useLogoInk, Wordmark, wordX, type LogoTone } from './Logo';
import { markHeight, wordWidth } from './logoPaths';
import { MarkLayers } from './MarkLayers';

// Loading indicator: the peacock breathing, `size` tall. Static under Reduce Motion; callers still show a text label.
export function LogoLoader({
  size = 64,
  tone = 'ink',
  label = 'Loading',
}: {
  size?: number;
  tone?: LogoTone;
  label?: string;
}) {
  const enabled = useMotionEnabled();
  const { ink, gold } = useLogoInk(tone);
  const layers = breathingLayers(useBreath(enabled), size);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-busy>
      <MarkLayers height={size} ink={ink} gold={gold} layers={layers} />
    </View>
  );
}

// Horizontal lockup whose peacock breathes while `busy` (e.g. saving). Same geometry as <Logo />.
export function LiveLogo({ height = 34, busy = false }: { height?: number; busy?: boolean }) {
  const enabled = useMotionEnabled();
  const { ink, gold } = useLogoInk('ink');
  const unit = height / markHeight;
  const layers = breathingLayers(useBreath(enabled && busy), height);
  const after = wordX - peacockWidth + wordWidth;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={busy ? `${appName}, saving` : appName}
      aria-busy={busy}
      style={{ flexDirection: 'row' }}
    >
      <MarkLayers height={height} ink={ink} gold={gold} layers={layers} />
      <Svg
        width={after * unit}
        height={height}
        viewBox={`${peacockWidth} 0 ${after} ${markHeight}`}
      >
        <Wordmark ink={ink} />
      </Svg>
    </View>
  );
}
