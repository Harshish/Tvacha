import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as NativeSplash from 'expo-splash-screen';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { usePalette } from './brand';
import { HeroDecor } from './Journal';
import { foldMinHeight, useLogoInk, type LogoTone } from './Logo';
import { driver, exit, settle, useMotionEnabled } from './motion';
import { markBase, markBud, markFold, markHead, markHeight, markLeft, markRight, wordGlyphs, wordScale, wordWidth } from './logoPaths';

// Pivots as percentages of the 55 x markHeight box: leaves turn on the base point, the bud grows from its own foot.
const base = `50% ${(markBase.y / markHeight * 100).toFixed(2)}%`;
const budFoot = `50% ${(31 / markHeight * 100).toFixed(2)}%`;
const breathe = Easing.inOut(Easing.sin);

type Layer = Animated.WithAnimatedValue<StyleProp<ViewStyle>>;

// The mark as four stacked layers so each part can move on the native driver.
function MarkLayers({ unit, ink, gold, fold = true, left, right, bud, head }: {
  unit: number; ink: string; gold: string; fold?: boolean; left?: Layer; right?: Layer; bud?: Layer; head?: Layer;
}) {
  const w = 55 * unit, h = markHeight * unit;
  const layer = (style: Layer | undefined, art: ReactNode) =>
    <Animated.View style={[StyleSheet.absoluteFill, style]}><Svg width={w} height={h} viewBox={`0 0 55 ${markHeight}`}>{art}</Svg></Animated.View>;
  return <View style={{ width: w, height: h }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
    {layer([{ transformOrigin: base }, left], <Path d={fold ? markLeft + markFold : markLeft} fill={ink} fillRule="evenodd" />)}
    {layer([{ transformOrigin: base }, right], <Path d={markRight} fill={ink} />)}
    {layer([{ transformOrigin: budFoot }, bud], <Path d={markBud} fill={ink} />)}
    {layer(head, <Circle cx={markHead.cx} cy={markHead.cy} r={markHead.r} fill={gold} />)}
  </View>;
}

// Breathing loop: leaves open 4°, the bud lifts, the bindu rises and swells. 2.4 s per breath.
function useBreath(on: boolean) {
  const [b] = useState(() => new Animated.Value(0));
  const moving = useRef(false);
  useEffect(() => {
    if (!on) {
      if (!moving.current) return;
      // Exhale to rest rather than snapping, so a short save never jolts the mark.
      moving.current = false;
      const rest = Animated.timing(b, { toValue: 0, duration: 320, easing: settle, useNativeDriver: driver, isInteraction: false });
      rest.start();
      return () => rest.stop();
    }
    moving.current = true;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(b, { toValue: 1, duration: 1200, easing: breathe, useNativeDriver: driver, isInteraction: false }),
      Animated.timing(b, { toValue: 0, duration: 1200, easing: breathe, useNativeDriver: driver, isInteraction: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [on, b]);
  return b;
}

// Transform lists (not styles) so callers can prepend their own steps: a later style's transform would replace an earlier one.
const breathMoves = (b: Animated.Value, unit: number) => {
  const turn = (to: string) => b.interpolate({ inputRange: [0, 1], outputRange: ['0deg', to] });
  const to = (from: number, end: number) => b.interpolate({ inputRange: [0, 1], outputRange: [from, end] });
  return {
    left: [{ rotate: turn('-4deg') }], right: [{ rotate: turn('4deg') }], bud: [{ scaleY: to(1, 1.05) }],
    head: [{ translateY: to(0, -1.5 * unit) }, { scale: to(1, 1.12) }], headOpacity: to(1, 0.82),
  };
};

// Loading indicator: the mark breathing. Static under Reduce Motion; callers still show a text label.
export function LogoLoader({ size = 55, tone = 'ink', label = 'Loading' }: { size?: number; tone?: LogoTone; label?: string }) {
  const enabled = useMotionEnabled();
  const { ink, gold } = useLogoInk(tone);
  const unit = size / 55;
  const m = breathMoves(useBreath(enabled), unit);
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-busy>
    <MarkLayers unit={unit} ink={ink} gold={gold} fold={size * markHeight / 55 >= foldMinHeight}
      left={{ transform: m.left }} right={{ transform: m.right }} bud={{ transform: m.bud }}
      head={{ opacity: m.headOpacity, transform: m.head }} />
  </View>;
}

// Horizontal lockup whose mark breathes while `busy` (e.g. saving). Same geometry as <Logo />.
export function LiveLogo({ height = 34, busy = false }: { height?: number; busy?: boolean }) {
  const enabled = useMotionEnabled();
  const { ink, gold } = useLogoInk('ink');
  const unit = height / markHeight;
  const m = breathMoves(useBreath(enabled && busy), unit);
  return <View accessible accessibilityRole="image" accessibilityLabel={busy ? 'Tvacha, saving' : 'Tvacha'} aria-busy={busy}
    style={{ flexDirection: 'row' }}>
    <MarkLayers unit={unit} ink={ink} gold={gold} fold={height >= foldMinHeight}
      left={{ transform: m.left }} right={{ transform: m.right }} bud={{ transform: m.bud }}
      head={{ opacity: m.headOpacity, transform: m.head }} />
    <Svg width={(13 + wordWidth) * unit} height={height} viewBox={`55 0 ${13 + wordWidth} ${markHeight}`}>
      <G fill={ink} transform={`translate(68 34) scale(${wordScale} ${-wordScale})`}>
        {wordGlyphs.map(([x, d]) => <Path key={x} d={d} transform={`translate(${x} 0)`} />)}
      </G>
    </Svg>
  </View>;
}

// Stacked lockup for the splash: mark, 13 units of air, then the wordmark with 13-unit capitals (width ≈ the mark's).
const capScale = 13 / 700;
const wordTop = 34 + 13 + 13 - 760 * capScale; // baseline at 60, ascender box 760 font units tall
const wordBox = 775 * capScale;
const lockupWidth = wordWidth / wordScale * capScale;
const lockupHeight = wordTop + wordBox;
const glyphStart = 700;
const introLength = glyphStart + (wordGlyphs.length - 1) * 40 + 360;
const glyphWidth = (i: number) => (wordGlyphs[i + 1]?.[0] ?? wordWidth / wordScale) - wordGlyphs[i][0];

/**
 * Brand splash on the theme's paper. Picks up from the native splash (a lone gold bindu at screen centre on the same
 * paper): the bindu rises, the bud grows beneath it, the leaves unfold and the wordmark settles in, among the same
 * ribbons as Today's hero, in the same places. No pen art: the splash stays minimal. Breathes until `ready`, then
 * fades out, so the lockup dissolves into a scene that is already there. Under Reduce Motion it shows the finished
 * lockup and leaves without movement.
 */
export const splashMarkWidth = 144; // dp; 1 unit = 144 / 55 ≈ φ² dp. The native splash image is sized to match.
export function BrandSplash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const { width, fontScale } = useWindowDimensions();
  const t = usePalette();
  const top = useSafeAreaInsets().top;
  // Where Today's hero will sit: below the top bar it reaches behind (phone bar 53 dp, wide bar 65 dp).
  const inset = top + (width >= 760 ? 65 : 53);
  const unit = Math.min(splashMarkWidth, width * 0.4) / 55;
  const [reduced, setReduced] = useState<boolean>();
  const [introDone, setIntroDone] = useState(false);
  const [v] = useState(() => ({
    head: new Animated.Value(0), bud: new Animated.Value(0), leaves: new Animated.Value(0),
    glyphs: wordGlyphs.map(() => new Animated.Value(0)), fade: new Animated.Value(1),
  }));
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });

  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then(r => { if (live) setReduced(r); }, () => { if (live) setReduced(false); });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (reduced === undefined) return;
    if (reduced) {
      [v.head, v.bud, v.leaves, ...v.glyphs].forEach(x => x.setValue(1));
      setIntroDone(true);
      return;
    }
    const step = (value: Animated.Value, delay: number, duration: number) =>
      Animated.timing(value, { toValue: 1, delay, duration, easing: settle, useNativeDriver: driver, isInteraction: false });
    const intro = Animated.parallel([
      step(v.head, 120, 640), step(v.bud, 260, 520), step(v.leaves, 380, 640),
      ...v.glyphs.map((g, i) => step(g, glyphStart + i * 40, 360)),
    ]);
    intro.start();
    // A timer, not the completion callback, ends the intro: a dropped callback must never strand the splash.
    const timer = setTimeout(() => setIntroDone(true), introLength);
    return () => { intro.stop(); clearTimeout(timer); };
  }, [reduced, v]);

  const b = useBreath(introDone && !ready && reduced === false);

  const leaving = introDone && ready;
  useEffect(() => {
    if (!leaving) return;
    if (reduced) { done.current(); return; }
    Animated.timing(v.fade, { toValue: 0, duration: 280, easing: exit, useNativeDriver: driver, isInteraction: false }).start();
    const timer = setTimeout(() => done.current(), 300);
    return () => clearTimeout(timer);
  }, [leaving, reduced, v]);

  // The bindu starts at the screen centre, where the native splash drew it.
  const startDrop = (lockupHeight / 2 - markHead.cy) * unit;
  const breath = breathMoves(b, unit);
  const leaf = (sign: 1 | -1, idle: typeof breath.left) => ({
    opacity: v.leaves.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
    transform: [
      { rotate: v.leaves.interpolate({ inputRange: [0, 1], outputRange: [`${28 * sign}deg`, '0deg'] }) },
      { scale: v.leaves.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
      ...idle,
    ],
  });

  return <Animated.View pointerEvents={leaving ? 'none' : 'auto'} accessible accessibilityRole="image" accessibilityLabel="Tvacha"
    onLayout={() => { void NativeSplash.hideAsync().catch(() => {}); }}
    style={[StyleSheet.absoluteFill, s.screen, { backgroundColor: t.canvas, opacity: v.fade }]}>
    <View aria-hidden pointerEvents="none" style={[StyleSheet.absoluteFill, s.clip]}><HeroDecor inset={inset} wide={width / fontScale >= 760} art={false} /></View>
    <View style={{ width: lockupWidth * unit, height: lockupHeight * unit, alignItems: 'center' }}>
      <MarkLayers unit={unit} ink={t.ink} gold={t.gold}
        left={leaf(1, breath.left)} right={leaf(-1, breath.right)}
        bud={{ opacity: v.bud.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
          transform: [{ scale: v.bud.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }, ...breath.bud] }}
        head={{ opacity: breath.headOpacity,
          transform: [{ translateY: v.head.interpolate({ inputRange: [0, 1], outputRange: [startDrop, 0] }) }, ...breath.head] }} />
      {wordGlyphs.map(([x, d], i) => <Animated.View key={x} style={{
        position: 'absolute', left: (x * capScale - 1) * unit, top: wordTop * unit, opacity: v.glyphs[i],
        transform: [{ translateY: v.glyphs[i].interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
      }}>
        <Svg width={(glyphWidth(i) * capScale + 2) * unit} height={wordBox * unit}
          viewBox={`${-1 / capScale} -760 ${glyphWidth(i) + 2 / capScale} 775`}>
          <Path d={d} fill={t.ink} transform="scale(1 -1)" />
        </Svg>
      </Animated.View>)}
    </View>
  </Animated.View>;
}

const s = StyleSheet.create({
  screen: { zIndex: 10, alignItems: 'center', justifyContent: 'center' },
  clip: { overflow: 'hidden' },
});
