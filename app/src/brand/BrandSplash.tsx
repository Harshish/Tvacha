import * as NativeSplash from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { driver, exit, settle } from '@/motion';
import { layout, usePalette } from '@/theme';
import { HeroDecor } from '@/ui/decor/HeroDecor';

import { breathMoves, useBreath } from './breath';
import { markHead, markHeight, wordGlyphs, wordWidth } from './logoPaths';
import { MarkLayers } from './MarkLayers';

// Stacked lockup for the splash: mark, 13 units of air, then the wordmark with 13-unit capitals (width ≈ the mark's).
const capScale = 13 / 21;
const wordTop = 47 - 3 * capScale; // The T starts at y=13; leave room above it for the handwritten h.
const wordBox = (markHeight - 10) * capScale;
const lockupWidth = wordWidth * capScale;
const lockupHeight = wordTop + wordBox;
const glyphStart = 700;
const introLength = glyphStart + (wordGlyphs.length - 1) * 40 + 360;
// Top bar heights Today's hero sits below: phone and wide.
const barHeight = { phone: 53, wide: 65 };

export const splashMarkWidth = 144; // dp; 1 unit = 144 / 55 ≈ φ² dp. The native splash image is sized to match.

/**
 * Brand splash on the theme's paper. Picks up from the native splash (a lone gold bindu at screen centre on the same
 * paper): the bindu rises, the bud grows beneath it, the leaves unfold and the wordmark settles in, among the same
 * ribbons as Today's hero, in the same places. No pen art: the splash stays minimal. Breathes until `ready`, then
 * fades out, so the lockup dissolves into a scene that is already there. Under Reduce Motion it shows the finished
 * lockup and leaves without movement.
 */
export function BrandSplash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const { width, fontScale } = useWindowDimensions();
  const t = usePalette();
  const top = useSafeAreaInsets().top;
  const inset = top + (width >= layout.wideNavigation ? barHeight.wide : barHeight.phone);
  const unit = Math.min(splashMarkWidth, width * 0.4) / 55;
  const [reduced, setReduced] = useState<boolean>();
  // Under Reduce Motion the intro is done at once; otherwise when its timer ends.
  const [introTimerDone, setIntroTimerDone] = useState(false);
  const introDone = reduced === true || introTimerDone;
  const [v] = useState(() => ({
    head: new Animated.Value(0),
    bud: new Animated.Value(0),
    leaves: new Animated.Value(0),
    glyphs: wordGlyphs.map(() => new Animated.Value(0)),
    fade: new Animated.Value(1),
  }));
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      r => {
        if (live) setReduced(r);
      },
      () => {
        if (live) setReduced(false);
      },
    );
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (reduced === undefined) return;
    if (reduced) {
      [v.head, v.bud, v.leaves, ...v.glyphs].forEach(x => x.setValue(1));
      return;
    }
    const step = (value: Animated.Value, delay: number, duration: number) =>
      Animated.timing(value, {
        toValue: 1,
        delay,
        duration,
        easing: settle,
        useNativeDriver: driver,
        isInteraction: false,
      });
    const intro = Animated.parallel([
      step(v.head, 120, 640),
      step(v.bud, 260, 520),
      step(v.leaves, 380, 640),
      ...v.glyphs.map((g, i) => step(g, glyphStart + i * 40, 360)),
    ]);
    intro.start();
    // A timer, not the completion callback, ends the intro: a dropped callback must never strand the splash.
    const timer = setTimeout(() => setIntroTimerDone(true), introLength);
    return () => {
      intro.stop();
      clearTimeout(timer);
    };
  }, [reduced, v]);

  const b = useBreath(introDone && !ready && reduced === false);

  const leaving = introDone && ready;
  useEffect(() => {
    if (!leaving) return;
    if (reduced) {
      done.current();
      return;
    }
    Animated.timing(v.fade, {
      toValue: 0,
      duration: 280,
      easing: exit,
      useNativeDriver: driver,
      isInteraction: false,
    }).start();
    const timer = setTimeout(() => done.current(), 300);
    return () => clearTimeout(timer);
  }, [leaving, reduced, v]);

  // The bindu starts at the screen centre, where the native splash drew it.
  const startDrop = (lockupHeight / 2 - markHead.cy) * unit;
  const breath = breathMoves(b, unit);
  const leaf = (sign: 1 | -1, idle: typeof breath.left) => ({
    opacity: v.leaves.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
    transform: [
      {
        rotate: v.leaves.interpolate({
          inputRange: [0, 1],
          outputRange: [`${28 * sign}deg`, '0deg'],
        }),
      },
      { scale: v.leaves.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
      ...idle,
    ],
  });

  return (
    <Animated.View
      pointerEvents={leaving ? 'none' : 'auto'}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Tvacha"
      onLayout={() => {
        void NativeSplash.hideAsync().catch(() => {});
      }}
      style={[StyleSheet.absoluteFill, s.screen, { backgroundColor: t.canvas, opacity: v.fade }]}
    >
      <View aria-hidden pointerEvents="none" style={[StyleSheet.absoluteFill, s.clip]}>
        <HeroDecor inset={inset} wide={width / fontScale >= layout.wideNavigation} art={false} />
      </View>
      <View
        style={{
          width: Math.max(55, lockupWidth) * unit,
          height: lockupHeight * unit,
          alignItems: 'center',
        }}
      >
        <MarkLayers
          unit={unit}
          ink={t.ink}
          gold={t.gold}
          left={leaf(1, breath.left)}
          right={leaf(-1, breath.right)}
          bud={{
            opacity: v.bud.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
            transform: [
              { scale: v.bud.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) },
              ...breath.bud,
            ],
          }}
          head={{
            opacity: breath.headOpacity,
            transform: [
              {
                translateY: v.head.interpolate({ inputRange: [0, 1], outputRange: [startDrop, 0] }),
              },
              ...breath.head,
            ],
          }}
        />
        {wordGlyphs.map((d, i) => (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              alignSelf: 'center',
              top: wordTop * unit,
              opacity: v.glyphs[i],
              transform: [
                {
                  translateY: v.glyphs[i].interpolate({ inputRange: [0, 1], outputRange: [8, 0] }),
                },
              ],
            }}
          >
            <Svg
              width={lockupWidth * unit}
              height={wordBox * unit}
              viewBox={`0 10 ${wordWidth} ${markHeight - 10}`}
            >
              <Path d={d} fill={t.ink} />
            </Svg>
          </Animated.View>
        ))}
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  screen: { zIndex: 10, alignItems: 'center', justifyContent: 'center' },
  clip: { overflow: 'hidden' },
});
