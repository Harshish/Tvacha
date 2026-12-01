import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Reveal } from '@/motion';
import { usePalette } from '@/theme';

import { atRight, Ribbon } from './decor/Ribbon';
import { Sprig, type Herb } from './decor/Sprig';
import { Copy, Eyebrow, Heading } from './Typography';

// Page title with two flowing ribbons sweeping across its top-right corner (the page colour, then a thin partner)
// and a pen sprig laid across them. Ribbons run long enough to leave the screen at both ends, even on wide windows.
export function ChapterTitle({
  title,
  hindi,
  eyebrow,
  detail,
  color,
  sprig = 'tulsi',
}: {
  title: string;
  hindi?: string;
  eyebrow: string;
  detail?: string;
  color?: string;
  sprig?: Herb;
}) {
  const t = usePalette();
  const { width } = useWindowDimensions();
  const main = color ?? t.gold;
  const length = 640 + Math.max(0, width - 720);
  return (
    <View style={s.chapter}>
      <Ribbon
        color={main}
        opacity={t.dark ? 0.22 : 0.5}
        length={length}
        thickness={60}
        amplitude={16}
        wavelength={220}
        angle={30}
        style={atRight(length, 60, 16, 40, -10)}
        seed={0}
      />
      <Ribbon
        color={main === t.sage ? t.gold : t.sage}
        opacity={t.dark ? 0.24 : 0.55}
        length={length}
        thickness={22}
        amplitude={7}
        wavelength={180}
        angle={30}
        period={11000}
        reverse
        style={atRight(length, 22, 7, -60, 72)}
        seed={3}
      />
      <Sprig
        kind={sprig}
        width={width < 440 ? 80 : 112}
        color={t.ink}
        opacity={t.dark ? 0.5 : 0.58}
        rotate={sprig === 'tulsi' ? 14 : -10}
        style={{ right: -18, top: -36 }}
      />
      <Eyebrow hindi={hindi} label={eyebrow} />
      <Reveal delay={50}>
        <Heading size="xl">{title}</Heading>
      </Reveal>
      {detail && <Copy muted>{detail}</Copy>}
    </View>
  );
}

const s = StyleSheet.create({
  chapter: { gap: 8, paddingTop: 12, paddingBottom: 4 },
});
