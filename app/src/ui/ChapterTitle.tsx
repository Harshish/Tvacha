import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Companion, type Mood, type Pose } from '@/brand/Companion';
import { Reveal } from '@/motion';
import { usePalette } from '@/theme';

import { atRight, Ribbon } from './decor/Ribbon';
import { Copy, Eyebrow, Heading } from './Typography';

// Page title with two flowing ribbons sweeping across its top-right corner (the page colour, then a thin partner)
// and Mor perched on them in the page's `pose`. Ribbons run long enough to leave the screen at both ends, even on
// wide windows.
export function ChapterTitle({
  title,
  hindi,
  eyebrow,
  detail,
  color,
  pose,
  mood = 'calm',
}: {
  title: string;
  hindi?: string;
  eyebrow: string;
  detail?: string;
  color?: string;
  // Mor's pose for this page; leave out to keep the corner to the ribbons alone.
  pose?: Pose;
  mood?: Mood;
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
      <View style={s.row}>
        <View style={s.text}>
          <Eyebrow hindi={hindi} label={eyebrow} />
          <Reveal delay={50}>
            <Heading size="xl">{title}</Heading>
          </Reveal>
          {detail && <Copy muted>{detail}</Copy>}
        </View>
        {pose && (
          <Companion size={width < 440 ? 92 : 120} pose={pose} mood={mood} unfurl style={s.mor} />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  chapter: { paddingTop: 12, paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  text: { flex: 1, gap: 8 },
  mor: { flexShrink: 0 },
});
