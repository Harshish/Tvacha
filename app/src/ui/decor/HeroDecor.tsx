import { useWindowDimensions } from 'react-native';

import { usePalette } from '@/theme';

import { Ribbon, ribbonBox } from './Ribbon';
import { Sprig } from './Sprig';

const ribbons = {
  wide: [
    { length: 1400, thickness: 150, amplitude: 34, wavelength: 420 },
    { length: 1400, thickness: 54, amplitude: 14, wavelength: 300 },
  ],
  narrow: [
    { length: 780, thickness: 90, amplitude: 22, wavelength: 240 },
    { length: 780, thickness: 34, amplitude: 10, wavelength: 190 },
  ],
};

// Today's hero composition, shared with the brand splash so the splash dissolves into the same scene.
// A broad gold ribbon and a thin peacock-teal partner stream across the top-right corner, running up behind the top bar and
// off the right edge, clear of the title; a tulsi sprig is laid across them. `inset` is the height of that bar.
// `art={false}` leaves out the pen art (the splash stays minimal: mark and colour only).
export function HeroDecor({
  inset,
  wide,
  art = true,
}: {
  inset: number;
  wide: boolean;
  art?: boolean;
}) {
  const t = usePalette();
  const { width } = useWindowDimensions();
  const [gold, sage] = wide ? ribbons.wide : ribbons.narrow;
  return (
    <>
      <Ribbon
        color={t.gold}
        opacity={t.dark ? 0.2 : 0.4}
        {...gold}
        angle={wide ? 28 : 34}
        style={{
          left: width - (wide ? 140 : 40) - gold.length / 2,
          top: inset + (wide ? 0 : 10) - ribbonBox(gold.thickness, gold.amplitude) / 2,
        }}
        seed={0}
      />
      <Ribbon
        color={t.accent}
        opacity={t.dark ? 0.3 : 0.32}
        {...sage}
        angle={wide ? 28 : 34}
        period={10000}
        reverse
        style={{
          left: width + 20 - sage.length / 2,
          top: inset + (wide ? 190 : 110) - ribbonBox(sage.thickness, sage.amplitude) / 2,
        }}
        seed={1}
      />
      {art && (
        <Sprig
          kind="tulsi"
          width={wide ? 160 : 88}
          color={t.ink}
          opacity={t.dark ? 0.55 : 0.62}
          rotate={12}
          style={{ right: wide ? 36 : -24, top: inset - (wide ? 4 : 26) }}
        />
      )}
    </>
  );
}
