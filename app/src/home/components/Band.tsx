import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Wave } from '@/ui';

export const waveHeight = 36;

// Full-width colour band with wavy edges. The waves and body form one clipped shape, so `decor` (spots, pen art)
// is placed against the whole band and can straddle a wave onto the paper beyond without being cut flat.
// Layers, back to front: the band's paint (waves and fill), the decor, then the content.
export function Band({
  color,
  close,
  decor,
  children,
}: {
  color: string;
  close?: boolean;
  decor: ReactNode;
  children: ReactNode;
}) {
  return (
    <View style={s.clip}>
      <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Wave color={color} height={waveHeight} />
        <View style={{ flex: 1, backgroundColor: color }} />
        {close && <Wave color={color} height={waveHeight} flip reverse period={30000} />}
      </View>
      <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
        {decor}
      </View>
      <View style={{ paddingTop: waveHeight, paddingBottom: close ? waveHeight : 0 }}>
        {children}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
