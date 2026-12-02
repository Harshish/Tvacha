import * as NativeSplash from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { driver, exit, settle } from '@/motion';
import { usePalette } from '@/theme';

import { Companion } from './Companion';
import { appName } from './identity';
import { markHeight, wordGlyphs, wordWidth } from './logoPaths';

// Stacked lockup for the splash: the peacock, 13 units of air, then the wordmark with 13-unit capitals.
// One unit = 1/55 of splashMarkWidth, as before, so the wordmark keeps its size.
const capScale = 13 / 21;
const peacockHeight = 60;
const peacockWide = peacockHeight;
const wordTop = peacockHeight + 13 - 3 * capScale; // The T starts at y=13; leave room above it for the handwritten h.
const wordBox = (markHeight - 10) * capScale;
const lockupWidth = wordWidth * capScale;
const lockupHeight = wordTop + wordBox;
const glyphStart = 400;
// Mor's shared unfurl takes 120 ms + 900 ms. Let it settle before dissolving into Today.
const introLength = Math.max(1100, glyphStart + (wordGlyphs.length - 1) * 40 + 360);
export const splashMarkWidth = 144; // dp; 1 unit = 144 / 55 dp.

/**
 * Only Mor and the wordmark on the theme's empty paper, continuing the native splash without decoration.
 * Breathes until `ready`, then fades into Today. Reduce Motion shows the finished lockup and leaves at once.
 */
export function BrandSplash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const { width } = useWindowDimensions();
  const t = usePalette();
  const unit = Math.min(splashMarkWidth, width * 0.4) / 55;
  const [reduced, setReduced] = useState<boolean>();
  // Under Reduce Motion the intro is done at once; otherwise when its timer ends.
  const [introTimerDone, setIntroTimerDone] = useState(false);
  const introDone = reduced === true || introTimerDone;
  const [v] = useState(() => ({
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
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', r => {
      live = false;
      setReduced(r);
    });
    return () => {
      live = false;
      listener?.remove();
    };
  }, []);

  useEffect(() => {
    if (reduced === undefined) return;
    if (reduced) {
      v.glyphs.forEach(x => x.setValue(1));
      return;
    }
    const step = (value: Animated.Value, delay: number, duration: number, easing = settle) =>
      Animated.timing(value, {
        toValue: 1,
        delay,
        duration,
        easing,
        useNativeDriver: driver,
        isInteraction: false,
      });
    const intro = Animated.parallel(v.glyphs.map((g, i) => step(g, glyphStart + i * 40, 360)));
    intro.start();
    // A timer, not the completion callback, ends the intro: a dropped callback must never strand the splash.
    const timer = setTimeout(() => setIntroTimerDone(true), introLength);
    return () => {
      intro.stop();
      clearTimeout(timer);
    };
  }, [reduced, v]);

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

  return (
    <Animated.View
      pointerEvents={leaving ? 'none' : 'auto'}
      accessible
      accessibilityRole="image"
      accessibilityLabel={appName}
      onLayout={() => {
        void NativeSplash.hideAsync().catch(() => {});
      }}
      style={[StyleSheet.absoluteFill, s.screen, { backgroundColor: t.canvas, opacity: v.fade }]}
    >
      <View
        style={{
          width: Math.max(peacockWide, lockupWidth) * unit,
          height: lockupHeight * unit,
          alignItems: 'center',
        }}
      >
        {reduced !== undefined && (
          <Companion
            size={peacockHeight * unit}
            unfurl={!reduced}
            breathe={introDone && !ready && !reduced}
          />
        )}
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
});
