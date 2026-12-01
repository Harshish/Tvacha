import * as NativeSplash from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { driver, exit, settle } from '@/motion';
import { layout, usePalette } from '@/theme';
import { HeroDecor } from '@/ui/decor/HeroDecor';

import { breathMoves, useBreath } from './breath';
import { appName } from './identity';
import { markHeight, wordGlyphs, wordWidth } from './logoPaths';
import { MarkLayers, type PeacockPart } from './MarkLayers';
import { peacockAspect, peacockBox } from './peacockPaths';

// Stacked lockup for the splash: the peacock, 13 units of air, then the wordmark with 13-unit capitals.
// One unit = 1/55 of splashMarkWidth, as before, so the wordmark keeps its size.
const capScale = 13 / 21;
const peacockHeight = 60;
const peacockWide = peacockHeight * peacockAspect;
const wordTop = peacockHeight + 13 - 3 * capScale; // The T starts at y=13; leave room above it for the handwritten h.
const wordBox = (markHeight - 10) * capScale;
const lockupWidth = wordWidth * capScale;
const lockupHeight = wordTop + wordBox;
const glyphStart = 700;

// The peacock assembles: the body rises into place, the tail feathers unfurl one after another from the tail's foot,
// then the crest springs from the crown with its gold drop last. [delay, duration] in ms.
const markLead = 80;
const markSteps: Record<PeacockPart, [number, number]> = {
  body: [0, 500],
  tall: [220, 650],
  mid: [360, 650],
  low: [500, 650],
  crest: [670, 650],
  gold: [780, 650],
};
const unfurl = Easing.bezier(0.2, 0.8, 0.2, 1);
const parts = Object.keys(markSteps) as PeacockPart[];
const introLength = Math.max(
  markLead + markSteps.gold[0] + markSteps.gold[1],
  glyphStart + (wordGlyphs.length - 1) * 40 + 360,
);
// Top bar heights Today's hero sits below: phone and wide.
const barHeight = { phone: 53, wide: 65 };

export const splashMarkWidth = 144; // dp; 1 unit = 144 / 55 dp.

/**
 * Brand splash on the theme's paper. Picks up from the native splash (the same paper, empty): the peacock assembles
 * and the wordmark settles in, among the same ribbons as Today's hero, in the same places. No pen art: the splash stays minimal. Breathes until `ready`, then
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
    mark: Object.fromEntries(parts.map(part => [part, new Animated.Value(0)])) as Record<
      PeacockPart,
      Animated.Value
    >,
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
      [...Object.values(v.mark), ...v.glyphs].forEach(x => x.setValue(1));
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
    const intro = Animated.parallel([
      ...parts.map(part =>
        step(v.mark[part], markLead + markSteps[part][0], markSteps[part][1], unfurl),
      ),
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

  const markHeightDp = peacockHeight * unit;
  const breath = breathMoves(b, markHeightDp);
  // The body rises 25 of the artwork's units; every other part unfurls: it turns 12° into place as it grows.
  const rise = (25 / peacockBox.height) * markHeightDp;
  const layer = (part: PeacockPart) => {
    const p = v.mark[part];
    const opacity = p.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 1, 1] });
    if (part === 'body') {
      return {
        opacity,
        transform: [
          { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) },
          ...breath.body,
        ],
      };
    }
    return {
      opacity: part === 'gold' ? Animated.multiply(opacity, breath.goldOpacity) : opacity,
      transform: [
        { rotate: p.interpolate({ inputRange: [0, 1], outputRange: ['12deg', '0deg'] }) },
        { scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
        ...breath[part],
      ],
    };
  };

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
      <View aria-hidden pointerEvents="none" style={[StyleSheet.absoluteFill, s.clip]}>
        <HeroDecor inset={inset} wide={width / fontScale >= layout.wideNavigation} art={false} />
      </View>
      <View
        style={{
          width: Math.max(peacockWide, lockupWidth) * unit,
          height: lockupHeight * unit,
          alignItems: 'center',
        }}
      >
        <MarkLayers
          height={markHeightDp}
          ink={t.ink}
          gold={t.gold}
          layers={Object.fromEntries(parts.map(part => [part, layer(part)]))}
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
