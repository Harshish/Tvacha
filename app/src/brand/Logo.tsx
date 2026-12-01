import Svg, { G, Path } from 'react-native-svg';

import { colors, usePalette } from '@/theme';

import { appName } from './identity';
import { markHeight, wordGlyphs, wordWidth } from './logoPaths';
import { peacock, peacockAspect, peacockBox } from './peacockPaths';

export type LogoTone = 'ink' | 'reverse';

// Horizontal lockup in wordmark units: the peacock as tall as the lockup, then air, then the wordmark.
export const peacockWidth = markHeight * peacockAspect;
export const wordX = peacockWidth + 9;
const lockupWidth = wordX + wordWidth;

// The peacock's parts in its own coordinates. Ink follows the theme; the crest's last drop is gold.
export function MarkShapes({ ink, gold }: { ink: string; gold: string }) {
  return (
    <>
      <Path d={peacock.body} fill={ink} />
      <Path d={peacock.featherTall} fill={ink} />
      <Path d={peacock.featherMid} fill={ink} />
      <Path d={peacock.featherLow} fill={ink} />
      <Path d={peacock.crestLeft} fill={ink} />
      <Path d={peacock.crestCentre} fill={ink} />
      <Path d={peacock.eye} fill={ink} />
      <Path d={peacock.crestGold} fill={gold} />
    </>
  );
}

export const useLogoInk = (tone: LogoTone) => {
  const t = usePalette();
  return tone === 'reverse'
    ? { ink: colors['cream-paper'], gold: colors['honey-gold'] }
    : { ink: t.ink, gold: t.gold };
};

// The wordmark glyphs, placed after the peacock in the horizontal lockup.
export function Wordmark({ ink }: { ink: string }) {
  return (
    <G fill={ink} transform={`translate(${wordX} 0)`}>
      {wordGlyphs.map((d, i) => (
        <Path key={i} d={d} />
      ))}
    </G>
  );
}

// Vector logo. Ink follows the theme (or reverses to cream on indigo); the crest's drop stays gold.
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
  const width = mark ? peacockWidth : lockupWidth;
  const scale = markHeight / peacockBox.height;
  return (
    <Svg
      accessible
      accessibilityRole="image"
      accessibilityLabel={appName}
      width={(height * width) / markHeight}
      height={height}
      viewBox={`0 0 ${width} ${markHeight}`}
    >
      <G transform={`scale(${scale}) translate(${-peacockBox.x} ${-peacockBox.y})`}>
        <MarkShapes ink={ink} gold={gold} />
      </G>
      {!mark && <Wordmark ink={ink} />}
    </Svg>
  );
}
