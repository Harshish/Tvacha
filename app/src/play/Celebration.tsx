import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { Companion } from '@/brand/Companion';
import { driver, useMotionEnabled } from '@/motion';
import { colors, radius, usePalette } from '@/theme';
import { Icon } from '@/ui';

import { ordinal } from './progress';

// Peacock plumage: gold, teal, jade, peacock blue, a blush and cream.
const confettiColors = [
  colors['honey-gold'],
  colors['peacock-teal'],
  colors.jade,
  colors['peacock-blue'],
  '#f7a1a6',
  colors['cream-paper'],
];
// Fixed scatter, so the confetti looks the same each time and tests stay stable.
const pieces = Array.from({ length: 28 }, (_, i) => ({
  x: ((i * 37) % 100) / 100,
  phase: ((i * 53) % 100) / 100,
  turn: (i * 47) % 360,
  wide: i % 3 === 0,
  // Every fourth piece falls as a little feather.
  feather: i % 4 === 1,
  color: confettiColors[i % confettiColors.length],
}));

// Shown when every routine for the day is done: Mor fans its tail open on a gold halo under falling plumage.
export function Celebration({
  visible,
  day,
  energy,
  onClose,
}: {
  visible: boolean;
  day: number;
  energy: number;
  onClose: () => void;
}) {
  const t = usePalette();
  const motion = useMotionEnabled();
  const { width, height } = useWindowDimensions();
  const [fall] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!visible || !motion) return;
    const loop = Animated.loop(
      Animated.timing(fall, {
        toValue: 1,
        duration: 3200,
        easing: Easing.linear,
        useNativeDriver: driver,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [visible, motion, fall]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[s.screen, { backgroundColor: t.deep }]}>
        <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
          {pieces.map((piece, i) => {
            const y = Animated.modulo(Animated.add(fall, piece.phase), 1).interpolate({
              inputRange: [0, 1],
              outputRange: [-24, height + 24],
            });
            return (
              <Animated.View
                key={i}
                style={[
                  s.piece,
                  piece.wide && s.wide,
                  piece.feather && s.feather,
                  {
                    left: piece.x * width,
                    backgroundColor: piece.color,
                    transform: [{ translateY: y }, { rotate: `${piece.turn}deg` }],
                  },
                ]}
              />
            );
          })}
        </View>
        <View style={[s.ground, { backgroundColor: t.sage }]} />
        <View style={s.medal}>
          <View style={[s.halo, { backgroundColor: colors['honey-gold'] }]} />
          <View style={[s.halo, s.haloOuter, { borderColor: colors['honey-gold'] }]} />
          {visible && <Companion size={200} mood="happy" unfurl />}
        </View>
        <View style={s.copy}>
          <View style={[s.max, { backgroundColor: t.gold }]}>
            <Icon name="sparkle" size={16} color={colors['deep-indigo']} />
            <Text style={s.maxText}>MAX</Text>
          </View>
          <Text accessibilityRole="header" style={s.title}>
            Woohoo!
          </Text>
          <Text style={s.detail}>
            Every routine is done on the {ordinal(day)} day of your ritual.
          </Text>
          <Text style={s.energy}>+{energy} energy today</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Keep going"
          onPress={onClose}
          style={({ pressed }) => [s.button, pressed && { opacity: 0.85 }]}
        >
          <Text style={s.buttonText}>Keep going</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, padding: 24 },
  piece: { position: 'absolute', top: 0, width: 8, height: 14, borderRadius: 2 },
  wide: { width: 14, height: 8 },
  feather: {
    width: 9,
    height: 18,
    borderTopLeftRadius: 9,
    borderTopRightRadius: 9,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 9,
  },
  ground: {
    position: 'absolute',
    left: -80,
    right: -80,
    bottom: -220,
    height: 420,
    borderRadius: 600,
    opacity: 0.25,
  },
  medal: { width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 150, height: 150, borderRadius: 75, opacity: 0.9 },
  haloOuter: {
    width: 204,
    height: 204,
    borderRadius: 102,
    borderWidth: 2,
    backgroundColor: 'transparent',
    opacity: 0.35,
  },
  copy: { alignItems: 'center', gap: 8, maxWidth: 360 },
  max: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  maxText: { fontSize: 13, fontWeight: '800', letterSpacing: 1.4, color: colors['deep-indigo'] },
  title: { fontSize: 34, lineHeight: 42, fontWeight: '800', color: colors['cream-paper'] },
  detail: { fontSize: 16, lineHeight: 24, textAlign: 'center', color: colors['cream-paper'] },
  energy: { fontSize: 15, fontWeight: '700', color: colors['honey-gold'] },
  button: {
    minHeight: 52,
    minWidth: 200,
    paddingHorizontal: 28,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors['honey-gold'],
  },
  buttonText: { fontSize: 16, fontWeight: '700', color: colors['deep-indigo'] },
});
