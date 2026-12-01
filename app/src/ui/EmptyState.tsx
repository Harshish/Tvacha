import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Companion, type Mood, type Pose } from '@/brand/Companion';
import { usePalette } from '@/theme';

import { Blob } from './decor/Blob';

// Mor on a soft colour spot, a title and a line of guidance for a list with nothing in it yet.
export function EmptyState({
  title,
  body,
  color,
  companion = 'calm',
  pose,
  children,
}: {
  title: string;
  body?: string;
  color?: string;
  // Mor's mood and pose.
  companion?: Mood;
  pose?: Pose;
  children?: ReactNode;
}) {
  const t = usePalette();
  return (
    <View style={s.empty}>
      <View aria-hidden style={s.art}>
        <Blob
          color={color ?? t.gold}
          size={112}
          variant={1}
          opacity={t.dark ? 0.25 : 0.45}
          style={{ left: 4, top: 0 }}
        />
        <Companion size={112} mood={companion} pose={pose} style={s.companion} />
      </View>
      <Text style={[s.title, { color: t.ink }]}>{title}</Text>
      {body && <Text style={[s.body, { color: t.muted }]}>{body}</Text>}
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  empty: { alignItems: 'center', gap: 8, paddingVertical: 20, paddingHorizontal: 12 },
  art: { width: 120, height: 112, alignItems: 'center', justifyContent: 'center' },
  companion: { position: 'absolute', left: 6, top: -6 },
  title: { fontSize: 17, lineHeight: 23, fontWeight: '700', textAlign: 'center' },
  body: { fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 340 },
});
