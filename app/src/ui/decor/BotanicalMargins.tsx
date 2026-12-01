import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { usePalette } from '@/theme';

import { Sprig } from './Sprig';

// One quiet, large pen piece fixed at the bottom-right margin, behind everything, so long screens never feel bare.
// Sections with their own art (Today's bands, chapter titles) carry the louder, hand-placed pieces; keeping this to a
// single faint tulsi stops any screen holding more than two or three herbs.
export function BotanicalMargins() {
  const { width } = useWindowDimensions();
  const t = usePalette();
  const size = Math.min(300, Math.max(150, width * 0.34));
  return (
    <View aria-hidden pointerEvents="none" style={[StyleSheet.absoluteFill, s.canvas]}>
      <Sprig
        kind="tulsi"
        width={size}
        color={t.ink}
        opacity={t.dark ? 0.16 : 0.14}
        rotate={-14}
        style={s.tulsi}
      />
    </View>
  );
}

const s = StyleSheet.create({
  canvas: { overflow: 'hidden' },
  tulsi: { right: '-8%', bottom: '-6%' },
});
