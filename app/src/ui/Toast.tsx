import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { driver, exit, settle, useMotionEnabled, useTween } from '@/motion';
import { usePalette, white } from '@/theme';

export type ToastMessage = { text: string; id: number };

const tickInk = '#1d3b24';
const InkPath = Animated.createAnimatedComponent(Path);

// The tick drawn in, like a pen stroke.
function InkTick() {
  const ink = useTween(1, { duration: 260, native: false });
  return (
    <Svg aria-hidden accessible={false} width={16} height={16} viewBox="0 0 24 24">
      <InkPath
        d="M4 12.5Q7 14 9 18Q13 12 20 6"
        fill="none"
        stroke={tickInk}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeDasharray="24 24"
        strokeDashoffset={
          ink.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) as unknown as number
        }
      />
    </Svg>
  );
}

// Save confirmation. Errors never go here; they stay in a Notice.
export function Toast({ message }: { message?: ToastMessage }) {
  const t = usePalette();
  const enabled = useMotionEnabled();
  // The last message stays on screen while it fades out.
  const [shown, setShown] = useState(message);
  if (message && message !== shown) setShown(message);
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!enabled) {
      progress.setValue(message ? 1 : 0);
      return;
    }
    const animation = message
      ? Animated.timing(progress, {
          toValue: 1,
          duration: 240,
          easing: settle,
          useNativeDriver: driver,
        })
      : Animated.timing(progress, {
          toValue: 0,
          duration: 160,
          easing: exit,
          useNativeDriver: driver,
        });
    animation.start();
    return () => animation.stop();
  }, [message, enabled, progress]);
  const notice = message ?? shown;
  if (!notice) return null;
  return (
    <View aria-hidden={!message} pointerEvents="none" style={s.wrap}>
      <Animated.View
        accessibilityLiveRegion="polite"
        aria-live="polite"
        style={[
          s.toast,
          {
            backgroundColor: t.dark ? t.surface : '#14203a',
            boxShadow: t.lift,
            opacity: progress,
            transform: [
              { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
            ],
          },
        ]}
      >
        <View style={[s.icon, { backgroundColor: t.sage }]}>
          <InkTick key={notice.id} />
        </View>
        <Text style={s.text}>{notice.text}</Text>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, bottom: 28, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 12,
    paddingRight: 18,
    paddingVertical: 12,
    borderRadius: 32,
    maxWidth: 420,
  },
  icon: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: white },
});
