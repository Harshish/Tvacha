import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Wave } from '@/ui';

const waveHeight = 28;

// One continuous section surface, bounded by quiet curves rather than overlapping ribbons.
export function Band({
  color,
  close,
  children,
}: {
  color: string;
  close?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={s.clip}>
      <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Wave color={color} height={waveHeight} />
        <View style={{ flex: 1, backgroundColor: color }} />
        {close && <Wave color={color} height={waveHeight} flip />}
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
