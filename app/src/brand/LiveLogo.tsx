import { View } from 'react-native';
import Svg from 'react-native-svg';

import { useMotionEnabled } from '@/motion';

import { breathingLayers, useBreath } from './breath';
import { foldMinHeight, useLogoInk, Wordmark, type LogoTone } from './Logo';
import { markHeight, wordWidth } from './logoPaths';
import { MarkLayers } from './MarkLayers';

// Loading indicator: the mark breathing. Static under Reduce Motion; callers still show a text label.
export function LogoLoader({
  size = 55,
  tone = 'ink',
  label = 'Loading',
}: {
  size?: number;
  tone?: LogoTone;
  label?: string;
}) {
  const enabled = useMotionEnabled();
  const { ink, gold } = useLogoInk(tone);
  const unit = size / 55;
  const layers = breathingLayers(useBreath(enabled), unit);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-busy>
      <MarkLayers
        unit={unit}
        ink={ink}
        gold={gold}
        fold={(size * markHeight) / 55 >= foldMinHeight}
        {...layers}
      />
    </View>
  );
}

// Horizontal lockup whose mark breathes while `busy` (e.g. saving). Same geometry as <Logo />.
export function LiveLogo({ height = 34, busy = false }: { height?: number; busy?: boolean }) {
  const enabled = useMotionEnabled();
  const { ink, gold } = useLogoInk('ink');
  const unit = height / markHeight;
  const layers = breathingLayers(useBreath(enabled && busy), unit);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={busy ? 'Tvacha, saving' : 'Tvacha'}
      aria-busy={busy}
      style={{ flexDirection: 'row' }}
    >
      <MarkLayers unit={unit} ink={ink} gold={gold} fold={height >= foldMinHeight} {...layers} />
      <Svg
        width={(13 + wordWidth) * unit}
        height={height}
        viewBox={`55 0 ${13 + wordWidth} ${markHeight}`}
      >
        <Wordmark ink={ink} />
      </Svg>
    </View>
  );
}
