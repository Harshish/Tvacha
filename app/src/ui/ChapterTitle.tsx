import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Companion, type Mood, type Pose } from '@/brand/Companion';
import { Reveal } from '@/motion';

import { Copy, Eyebrow, Heading } from './Typography';

// A consistent title block: handwriting, one Mor, then supporting copy across the full reading width.
export function ChapterTitle({
  title,
  hindi,
  eyebrow,
  detail,
  pose,
  mood = 'calm',
}: {
  title: string;
  hindi?: string;
  eyebrow: string;
  detail?: string;
  // Omit when the page's empty state already includes Mor.
  pose?: Pose;
  mood?: Mood;
}) {
  const { width } = useWindowDimensions();
  return (
    <View style={s.chapter}>
      <View style={s.row}>
        <View style={s.text}>
          <Eyebrow hindi={hindi} label={eyebrow} />
          <Reveal delay={50}>
            <Heading size="xl">{title}</Heading>
          </Reveal>
        </View>
        {pose && (
          <Companion size={width < 440 ? 80 : 104} pose={pose} mood={mood} unfurl style={s.mor} />
        )}
      </View>
      {detail && <Copy muted>{detail}</Copy>}
    </View>
  );
}

const s = StyleSheet.create({
  chapter: { paddingTop: 12, paddingBottom: 8, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  text: { flex: 1, gap: 8 },
  mor: { flexShrink: 0 },
});
