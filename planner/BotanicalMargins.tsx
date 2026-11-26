import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { usePalette } from './brand';

export function BotanicalMargins() {
  const { width } = useWindowDimensions();
  const t = usePalette();
  const size = Math.min(230, Math.max(100, width * 0.26));
  const ink = { tintColor: t.ink, opacity: t.dark ? 0.21 : 0.17 };
  return <View aria-hidden pointerEvents="none" style={[StyleSheet.absoluteFill, s.canvas]}>
    <Image accessible={false} resizeMode="contain" source={require('./assets/botanicals/tulsi.png')}
      style={[s.tulsi, ink, { width: size, height: size * 1.2 }]} />
    <Image accessible={false} resizeMode="contain" source={require('./assets/botanicals/amla.png')}
      style={[s.amla, ink, { width: size * 0.72, height: size * 0.67 }]} />
    <Image accessible={false} resizeMode="contain" source={require('./assets/botanicals/turmeric.png')}
      style={[s.turmeric, ink, { width: size * 0.9, height: size * 0.82 }]} />
  </View>;
}
const s = StyleSheet.create({
  canvas: { overflow: 'hidden' },
  tulsi: { position: 'absolute', right: '2%', top: '12%', transform: [{ rotate: '10deg' }] },
  amla: { position: 'absolute', left: '-2%', top: '48%', transform: [{ rotate: '-15deg' }] },
  turmeric: { position: 'absolute', right: '1%', bottom: '3%', transform: [{ rotate: '-12deg' }] },
});
