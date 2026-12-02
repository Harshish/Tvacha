import { useEffect, useId, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { driver, settle, useMotionEnabled } from '@/motion';
import { colors } from '@/theme';

import { useBreath } from './breath';

// Mor (मोर, peacock): the journal's companion. A plump, flat-drawn peacock with a fanned teal tail, gold-rimmed
// eye-spots and the brand's gold crest drops. It is decoration that mirrors the day, never a judge of skin:
// `calm` while there is care to do, `happy` once the day's routines are done, `rest` on a free day.
export type Mood = 'calm' | 'happy' | 'rest';
// What Mor is up to on each page: just standing, waving hello (Today), holding a checklist (Routines), stirring a
// bowl of paste (Recipes), reading a recipe (a recipe), or watching the sand run (a routine in progress).
export type Pose = 'stand' | 'wave' | 'plan' | 'cook' | 'read' | 'time';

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
const paper = '#fffaf0';
const clay = { body: '#c8693f', rim: '#a5522f', stripe: '#e9a36f', wood: '#b07a45' };
const steam = '#9fb7b3';
const sky = '#6aa8dc';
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

// The near wing's tip, reaching forward to hold whatever Mor carries.
function Grip({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <Path
      d="M0 0 C-6 -8 -4 -20 6 -24 C14 -18 12 -6 0 0 Z"
      transform={`translate(${x} ${y}) rotate(${angle})`}
      fill={plumage.wing}
      stroke={gold}
      strokeWidth={2.2}
      strokeLinejoin="round"
    />
  );
}

function Tick({ x, y }: { x: number; y: number }) {
  return (
    <Path
      d={`M${x} ${y} l3 3 l6 -7`}
      stroke={feather.deep}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  );
}

// What Mor holds, drawn in front of the body.
function Prop({ pose }: { pose: Pose }) {
  switch (pose) {
    case 'plan':
      return (
        <>
          <G transform="rotate(10 164 135)">
            <Rect
              x={146}
              y={112}
              width={36}
              height={46}
              rx={5}
              fill={paper}
              stroke={gold}
              strokeWidth={2.4}
            />
            <Rect x={156} y={108} width={16} height={7} rx={3} fill={feather.deep} />
            <Tick x={151} y={125} />
            <Tick x={151} y={136} />
            <G stroke="#c3cdd6" strokeWidth={2.4} strokeLinecap="round">
              <Path d="M163 126 h13 M163 137 h10 M152 148 h22" />
            </G>
          </G>
          <Grip x={148} y={156} angle={40} />
        </>
      );
    case 'cook':
      return (
        <>
          <G stroke={steam} strokeWidth={2.2} strokeLinecap="round" fill="none" opacity={0.8}>
            <Path d="M156 150 q-5 -6 0 -12 q5 -6 0 -12" />
            <Path d="M166 146 q-4 -5 0 -10 q4 -5 0 -10" />
          </G>
          <Path d="M174 162 L191 128" stroke={clay.wood} strokeWidth={4.2} strokeLinecap="round" />
          <Path d="M140 160 H190 Q187 187 165 187 Q143 187 140 160 Z" fill={clay.body} />
          <Path d="M143 171 H187" stroke={clay.stripe} strokeWidth={2.2} strokeLinecap="round" />
          <Ellipse cx={165} cy={160} rx={25} ry={5.5} fill={clay.rim} />
          <Ellipse cx={165} cy={160} rx={21} ry={3.6} fill={gold} />
          <Grip x={142} y={168} angle={70} />
        </>
      );
    case 'read':
      return (
        <>
          <Path d="M136 131 V161 Q150 154 164 160 Q178 154 192 161 V131 Z" fill={plumage.head} />
          <Path d="M139 128 Q151 122 164 128 V157 Q151 151 139 157 Z" fill={paper} />
          <Path d="M164 128 Q177 122 189 128 V157 Q177 151 164 157 Z" fill={paper} />
          <G stroke="#c3cdd6" strokeWidth={2} strokeLinecap="round">
            <Path d="M144 135 q7 -3 15 0 M144 142 q7 -3 15 0 M144 149 q5 -2 10 0" />
            <Path d="M169 135 q7 -3 15 0 M169 142 q7 -3 15 0" />
          </G>
          <Ellipse cx={176} cy={149} rx={4} ry={3} fill={gold} />
          <Grip x={142} y={158} angle={52} />
        </>
      );
    case 'time':
      return (
        <>
          <Path
            d="M168 150 Q168 164 177 167 Q186 164 186 150 Z M168 183 Q168 170 177 167 Q186 170 186 183 Z"
            fill="#e8f4ff"
            stroke="#9bc0e0"
            strokeWidth={1.8}
          />
          <Path d="M171 155 Q177 162 183 155 Z M170 183 Q177 173 184 183 Z" fill={gold} />
          <Path d="M177 165 V176" stroke={gold} strokeWidth={1.6} strokeLinecap="round" />
          <G stroke={gold} strokeWidth={3} strokeLinecap="round">
            <Path d="M163 148 H191 M163 185 H191" />
            <Path d="M165 149 V184 M189 149 V184" strokeWidth={2} />
          </G>
          <Grip x={156} y={166} angle={62} />
        </>
      );
    default:
      return null;
  }
}

// Little sleepy z's drifting up on a rest day.
function Snooze() {
  const z = (x: number, y: number, k: number) => `M${x} ${y} h${k} l${-k} ${k} h${k}`;
  return (
    <G stroke={sky} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <Path d={z(166, 40, 10)} />
      <Path d={z(182, 22, 7)} />
    </G>
  );
}

// Waving: the near wing lifts from the shoulder and swings out and back twice, then rests a beat.
const shoulder = { x: 150, y: 128 };
function useWave(on: boolean) {
  const [w] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!on) {
      w.setValue(0);
      return;
    }
    const swing = (toValue: number) =>
      Animated.timing(w, {
        toValue,
        duration: 240,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: driver,
        isInteraction: false,
      });
    const loop = Animated.loop(
      Animated.sequence([swing(1), swing(0), swing(1), swing(0), Animated.delay(1600)]),
    );
    loop.start();
    return () => loop.stop();
  }, [on, w]);
  return w;
}

export function Companion({
  size = 120,
  mood = 'calm',
  pose = 'stand',
  breathe = true,
  unfurl = false,
  style,
}: {
  size?: number;
  mood?: Mood;
  pose?: Pose;
  // Gentle idle breath: the tail fans a little, the crest sways. Off under Reduce Motion.
  breathe?: boolean;
  // Grow in on mount: the body rises, the tail fans open from folded and the crest springs up.
  unfurl?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const motion = useMotionEnabled();
  const id = `mor${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const b = useBreath(motion && breathe);
  const wave = useWave(motion && breathe && pose === 'wave');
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
  const rise = [
    { translateY: b.interpolate({ inputRange: [0, 1], outputRange: [0, -1.6 * unit * 2] }) },
    { translateY: grow.interpolate({ inputRange: [0, 1], outputRange: [14 * unit, 0] }) },
  ];
  const appear = grow.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] });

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
          <Prop pose={pose} />
        </>,
        undefined,
        rise,
        appear,
      )}
      {pose === 'wave' &&
        layer(
          <G transform={`translate(${shoulder.x} ${shoulder.y}) rotate(48)`}>
            <Path
              d="M0 4 C-14 -6 -16 -30 -4 -44 C2 -46 6 -44 8 -40 C16 -24 12 -4 0 4 Z"
              fill={plumage.wing}
              stroke={gold}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <Path
              d="M-3 -8 q3 -12 1 -26 M4 -10 q3 -10 2 -20"
              stroke={plumage.wingDeep}
              strokeWidth={2}
              strokeLinecap="round"
              fill="none"
            />
          </G>,
          origin(shoulder),
          [
            ...rise,
            {
              rotate: Animated.add(
                grow.interpolate({ inputRange: [0, 1], outputRange: [80, 0] }),
                wave.interpolate({ inputRange: [0, 1], outputRange: [0, 22] }),
              ).interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] }),
            },
          ],
          appear,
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
          ...rise,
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
            {pose === 'stand' && <Sparkle x={184} y={150} r={6} />}
          </>,
          undefined,
          undefined,
          grow.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 0, 1] }),
        )}
      {mood === 'rest' && layer(<Snooze />, undefined, rise, appear)}
    </View>
  );
}
