import { View } from 'react-native';

import { Companion } from './Companion';
import { Logo, type LogoTone } from './Logo';

// Mor's plumage stays the same on light and dark surfaces. Keep tone compatible with existing callers.
export function LogoLoader({
  size = 64,
  label = 'Loading',
}: {
  size?: number;
  tone?: LogoTone;
  label?: string;
}) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-busy>
      <Companion size={size} />
    </View>
  );
}

export function LiveLogo({ height = 34, busy = false }: { height?: number; busy?: boolean }) {
  return <Logo height={height} busy={busy} />;
}
