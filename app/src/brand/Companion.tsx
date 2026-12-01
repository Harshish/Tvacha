import { useEffect, useId, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { driver, settle, useMotionEnabled } from '@/motion';
import { colors } from '@/theme';

import { useBreath } from './breath';

// Mor (मोर, peacock): the journal's companion. A plump, flat-drawn peacock with a fanned teal tail, gold-rimmed
// eye-spots and the brand's gold crest drops. It is decoration that mirrors the day, never a judge of skin:
// `calm` while there is care to do, `happy` once the day's routines are done, `rest` on a free day.
export type Mood = 'calm' | 'happy' | 'rest';

const box = 200;
// Where the tail feathers meet the body, and the crown the crest grows from, in artwork units.
const tailFoot = { x: 104, y: 150 };
const crown = { x: 130, y: 46 };
// Fan angles, back to front; each feather is drawn pointing straight up from the tail's foot.
const fan = [-82, -56, -30, -6];

// One feather pointing up from (0,0): a leaf with a gold rim and an eye-spot near its tip.
function Feather({ id }: { id: string }) {
  return (
    <>
      <Path
        d="M0 0 C-24 -28 -30 -70 0 -96 C30 -70 24 -28 0 0 Z"
        fill={`url(#${id}-tail)`}
        stroke={colors['honey-gold']}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Path d="M0 -4 L0 -50" stroke={feather.vein} strokeWidth={2} strokeLinecap="round" />
      <Ellipse cx={0} cy={-66} rx={13} ry={18} fill={colors['honey-gold']} />
      <Ellipse cx={0} cy={-64} rx={8} ry={11.5} fill={feather.eye} />
      <Ellipse cx={-2} cy={-68} rx={2.4} ry={3.2} fill={feather.shine} opacity={0.7} />
    </>
  );
}

const feather = {
  deep: '#0d7468',
  light: '#22a98f',
  vein: '#7fd6c2',
  eye: '#24489a',
  shine: '#cfe0ff',
};
const plumage = { head: '#2d5fc4', belly: '#178f8e', wing: '#27ab92', wingDeep: '#178a7a' };
const face = '#fdf4e6';
const eyeInk = '#1b2338';
const blush = '#f39a93';
const gold = colors['honey-gold'];

function Eyes({ mood }: { mood: Mood }) {
  if (mood === 'happy') {
    return (
      <>
        <Ellipse cx={128} cy={74} rx={5} ry={6} fill={eyeInk} />
        <Ellipse cx={146} cy={73} rx={5} ry={6} fill={eyeInk} />
        <Circle cx={129.8} cy={71.6} r={1.8} fill="#fff" />
        <Circle cx={147.8} cy={70.6} r={1.8} fill="#fff" />
      </>
    );
  }
  // Closed eyes, like the brand mark: smiling arcs when calm, low and soft at rest.
  const arc = mood === 'calm' ? 'q5 -5.5 10 0' : 'q5 3.5 10 0';
  return (
    <G stroke={eyeInk} strokeWidth={2.6} strokeLinecap="round" fill="none">
      <Path d={`M123 ${mood === 'calm' ? 75 : 74} ${arc}`} />
      <Path d={`M141 ${mood === 'calm' ? 74 : 73} ${arc}`} />
    </G>
  );
}

function Sparkle({ x, y, r }: { x: number; y: number; r: number }) {
  const k = r * 0.28;
  return (
    <Path
      d={`M${x} ${y - r} Q${x + k} ${y - k} ${x + r} ${y} Q${x + k} ${y + k} ${x} ${y + r} Q${x - k} ${y + k} ${x - r} ${y} Q${x - k} ${y - k} ${x} ${y - r} Z`}
      fill={gold}
    />
  );
}

export function Companion({
  size = 120,
  mood = 'calm',
  breathe = true,
  unfurl = false,
  style,
}: {
  size?: number;
  mood?: Mood;
  // Gentle idle breath: the tail fans a little, the crest sways. Off under Reduce Motion.
  breathe?: boolean;
  // Grow in on mount: the body rises, the tail fans open from folded and the crest springs up.
  unfurl?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const motion = useMotionEnabled();
  const id = `mor${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const b = useBreath(motion && breathe);
  const [grow] = useState(() => new Animated.Value(unfurl ? 0 : 1));
  useEffect(() => {
    if (!unfurl) return;
    if (!motion) {
      grow.setValue(1);
      return;
    }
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

  const unit = size / box;
  const origin = (p: { x: number; y: number }) => `${p.x * unit}px ${p.y * unit}px`;
  const between = (from: number, to: number) =>
    Animated.add(
      grow.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }),
      b.interpolate({ inputRange: [0, 1], outputRange: [0, to] }),
    );
  const layer = (
    art: ReactNode,
    transformOrigin?: string,
    transform?: object[],
    opacity?: unknown,
  ) => (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        transformOrigin ? { transformOrigin } : null,
        { transform, opacity } as object,
      ]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${box} ${box}`}>
        {art}
      </Svg>
    </Animated.View>
  );
  const defs = (
    <Defs>
      <LinearGradient
        id={`${id}-tail`}
        x1="0"
        y1="0"
        x2="0"
        y2="-96"
        gradientUnits="userSpaceOnUse"
      >
        <Stop offset="0" stopColor={feather.deep} />
        <Stop offset="1" stopColor={feather.light} />
      </LinearGradient>
      <LinearGradient
        id={`${id}-body`}
        x1="0"
        y1="44"
        x2="0"
        y2="180"
        gradientUnits="userSpaceOnUse"
      >
        <Stop offset="0.25" stopColor={plumage.head} />
        <Stop offset="1" stopColor={plumage.belly} />
      </LinearGradient>
    </Defs>
  );
  const scale = grow.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });

  return (
    <View
      style={[{ width: size, height: size }, style]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      aria-hidden
      pointerEvents="none"
    >
      {layer(<Ellipse cx={122} cy={190} rx={44} ry={5} fill={eyeInk} opacity={0.1} />)}
      {fan.map((angle, i) =>
        layer(
          <>
            {defs}
            <G transform={`translate(${tailFoot.x} ${tailFoot.y}) rotate(${angle})`}>
              <Feather id={id} />
            </G>
          </>,
          origin(tailFoot),
          [
            {
              // Back feathers swing furthest as the tail opens and as it breathes.
              rotate: between(48 - i * 10, -3.5 + i * 1.2).interpolate({
                inputRange: [-360, 360],
                outputRange: ['-360deg', '360deg'],
              }),
            },
            { scale },
          ],
        ),
      )}
      {layer(
        <>
          {defs}
          {/* Body, neck and head share one gradient so they read as one bird. */}
          <G fill={`url(#${id}-body)`}>
            <Ellipse cx={122} cy={144} rx={40} ry={36} />
            <Ellipse cx={130} cy={106} rx={19} ry={28} />
            <Circle cx={134} cy={74} r={30} />
          </G>
          <Path
            d="M88 140 C92 120 118 116 134 126 C142 140 132 166 108 168 C94 166 86 154 88 140 Z"
            fill={plumage.wing}
            stroke={gold}
            strokeWidth={2.6}
          />
          <Path
            d="M98 146 q10 -8 22 -4 M100 156 q10 -6 20 -3"
            stroke={plumage.wingDeep}
            strokeWidth={2.2}
            fill="none"
            strokeLinecap="round"
          />
          <Ellipse cx={138} cy={77} rx={21} ry={19} fill={face} />
          <Circle cx={124} cy={85} r={4.6} fill={blush} opacity={0.45} />
          <Circle cx={151} cy={84} r={4.2} fill={blush} opacity={0.45} />
          <Eyes mood={mood} />
          <Path d="M150 80 Q163 82 163 85 Q157 90 150 89 Z" fill={gold} />
          {mood === 'happy' && (
            <Path
              d="M151 89 q4 3 8 0"
              stroke="#c4553f"
              strokeWidth={2}
              fill="none"
              strokeLinecap="round"
            />
          )}
          <G stroke={gold} strokeWidth={3.4} strokeLinecap="round" fill="none">
            <Path d="M114 176 v10 m-5 0 h10" />
            <Path d="M132 177 v10 m-5 0 h10" />
          </G>
        </>,
        undefined,
        [
          { translateY: b.interpolate({ inputRange: [0, 1], outputRange: [0, -1.6 * unit * 2] }) },
          { translateY: grow.interpolate({ inputRange: [0, 1], outputRange: [14 * unit, 0] }) },
        ],
        grow.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
      )}
      {layer(
        <G>
          <Path
            d={`M${crown.x} ${crown.y} Q124 34 118 26 M${crown.x} ${crown.y} Q130 30 132 18 M${crown.x} ${crown.y} Q138 34 146 26`}
            stroke={gold}
            strokeWidth={2.2}
            fill="none"
            strokeLinecap="round"
          />
          <Ellipse cx={116} cy={22} rx={5.5} ry={8} transform="rotate(-28 116 22)" fill={gold} />
          <Ellipse cx={132} cy={14} rx={5.5} ry={8.5} fill={gold} />
          <Ellipse cx={148} cy={22} rx={5.5} ry={8} transform="rotate(28 148 22)" fill={gold} />
        </G>,
        origin(crown),
        [
          {
            rotate: between(-30, -6).interpolate({
              inputRange: [-360, 360],
              outputRange: ['-360deg', '360deg'],
            }),
          },
          { scale: grow.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.4, 1] }) },
        ],
      )}
      {mood === 'happy' &&
        layer(
          <>
            <Sparkle x={34} y={40} r={9} />
            <Sparkle x={178} y={44} r={7} />
            <Sparkle x={184} y={150} r={6} />
          </>,
          undefined,
          undefined,
          grow.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 0, 1] }),
        )}
    </View>
  );
}
