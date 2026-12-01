import Svg, { Circle, G, Path } from 'react-native-svg';

import { colors, usePalette } from '@/theme';

import {
  markBud,
  markFold,
  markHead,
  markHeight,
  markLeft,
  markRight,
  wordGlyphs,
  wordWidth,
} from './logoPaths';

export type LogoTone = 'ink' | 'reverse';
// Below this height the 1.7-unit fold cut blurs into the leaf, so the small optical size drops it.
export const foldMinHeight = 20;

// Leaf + fold, right leaf, bud. Fill-rule evenodd cuts the fold out of the left leaf.
export function MarkShapes({ fill, fold = true }: { fill: string; fold?: boolean }) {
  return (
    <>
      <Path d={fold ? markLeft + markFold : markLeft} fill={fill} fillRule="evenodd" />
      <Path d={markRight} fill={fill} />
      <Path d={markBud} fill={fill} />
    </>
  );
}

export const useLogoInk = (tone: LogoTone) => {
  const t = usePalette();
  return tone === 'reverse'
    ? { ink: colors['cream-paper'], gold: colors['honey-gold'] }
    : { ink: t.ink, gold: t.gold };
};

// The wordmark glyphs, placed after the mark in the horizontal lockup.
export function Wordmark({ ink }: { ink: string }) {
  return (
    <G fill={ink} transform="translate(68 0)">
      {wordGlyphs.map((d, i) => (
        <Path key={i} d={d} />
      ))}
    </G>
  );
}

// Vector logo. Ink follows the theme (or reverses to cream on indigo); the bindu stays gold.
export function Logo({
  height = 34,
  mark = false,
  tone = 'ink',
}: {
  height?: number;
  mark?: boolean;
  tone?: LogoTone;
}) {
  const { ink, gold } = useLogoInk(tone);
  const width = mark ? 55 : 68 + wordWidth;
  return (
    <Svg
      accessible
      accessibilityRole="image"
      accessibilityLabel="Tvacha"
      width={(height * width) / markHeight}
      height={height}
      viewBox={`0 0 ${width} ${markHeight}`}
    >
      <MarkShapes fill={ink} fold={height >= foldMinHeight} />
      <Circle cx={markHead.cx} cy={markHead.cy} r={markHead.r} fill={gold} />
      {!mark && <Wordmark ink={ink} />}
    </Svg>
  );
}
