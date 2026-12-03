import { useEffect, useId, useState } from 'react';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { driver, settle, useMotionEnabled } from '@/motion';

import { useBreath } from './breath';
import { beadRadius, markBox, markColors as c, plumes, type Plume } from './markGeometry';

const toDeg = (v: Animated.AnimatedAddition) =>
  v.interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] });

function Feather({ plume: p, fill }: { plume: Plume; fill: string }) {
  return (
    <G transform={`rotate(${p.angle})`}>
      <Path d={p.d} fill={fill} stroke={c.gold} strokeWidth={3} strokeLinejoin="round" />
      <Path
        d={`M0 ${p.vein.y1} V${p.vein.y2}`}
        stroke={c.vein}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Ellipse {...p.eye} fill={c.gold} />
      <Ellipse {...p.heart} fill={c.eye} />
      <Ellipse {...p.shine} fill={c.shine} opacity={0.75} />
    </G>
  );
}

/**
 * The Tvacha mark: three golden-ratio plumes from one gold bead. It moves only as growth and breath.
 * `unfurl` grows the plumes from folded upright and opens the fan (900 ms after a 120 ms lead);
 * `breathe` fans the side plumes a few degrees every 2.4 s. Both stay still when motion is off.
 */
export function FeatherMark({
  size = 64,
  breathe = false,
  unfurl = false,
  style,
}: {
  size?: number;
  breathe?: boolean;
  unfurl?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const motion = useMotionEnabled();
  const id = `mark${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const b = useBreath(motion && breathe);
  const [grow] = useState(() => new Animated.Value(unfurl ? 0 : 1));
  useEffect(() => {
    if (!unfurl || !motion) {
      grow.setValue(1);
      return;
    }
    grow.setValue(0);
    const run = Animated.timing(grow, {
      toValue: 1,
      duration: 900,
      delay: 120,
      easing: settle,
      useNativeDriver: driver,
    });
    run.start();
    return () => run.stop();
  }, [unfurl, motion, grow]);

  const unit = size / markBox.size;
  // Every plume grows from the bead.
  const foot = `${-markBox.x * unit}px ${-markBox.y * unit}px`;
  const viewBox = `${markBox.x} ${markBox.y} ${markBox.size} ${markBox.size}`;
  const scale = grow.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });
  const rise = {
    translateY: Animated.add(
      grow.interpolate({ inputRange: [0, 1], outputRange: [size * 0.07, 0] }),
      b.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.012] }),
    ),
  };
  const defs = (
    <Defs>
      <LinearGradient id={`${id}-plume`} x1="0" y1="1" x2="0" y2="0">
        <Stop offset="0" stopColor={c.deep} />
        <Stop offset="1" stopColor={c.light} />
      </LinearGradient>
    </Defs>
  );

  return (
    <View
      style={[{ width: size, height: size }, style]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      aria-hidden
      pointerEvents="none"
    >
      {plumes.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            StyleSheet.absoluteFill,
            {
              transformOrigin: foot,
              transform: [
                rise,
                {
                  // Folded upright at first; side plumes fan a little wider on each breath.
                  rotate: toDeg(
                    Animated.add(
                      grow.interpolate({ inputRange: [0, 1], outputRange: [-p.angle, 0] }),
                      b.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, Math.sign(p.angle) * 2.5],
                      }),
                    ),
                  ),
                },
                { scale },
              ],
            } as object,
          ]}
        >
          <Svg width={size} height={size} viewBox={viewBox}>
            {defs}
            <Feather plume={p} fill={`url(#${id}-plume)`} />
          </Svg>
        </Animated.View>
      ))}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [rise],
            opacity: grow.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
          } as object,
        ]}
      >
        <Svg width={size} height={size} viewBox={viewBox}>
          <Circle r={beadRadius} fill={c.gold} />
        </Svg>
      </Animated.View>
    </View>
  );
}
