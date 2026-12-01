import { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { driver, Entrance, exit, useMotionEnabled } from '@/motion';
import { useJournalSounds } from '@/sound/JournalSounds';
import { usePalette } from '@/theme';
import { CloseButton, Toggle } from '@/ui';

import { ThemeSwitch } from './ThemeSwitch';

// Appearance settings. Phones: a bottom sheet. Wide windows: a small popover under the Appearance button.
// Stays mounted while it animates out.
export function AppearanceMenu({
  expanded,
  wide,
  close,
}: {
  expanded: boolean;
  wide: boolean;
  close: () => void;
}) {
  const t = usePalette();
  const motion = useMotionEnabled();
  const sounds = useJournalSounds();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(false);
  const [progress] = useState(() => new Animated.Value(0));
  // Mount on open; unmount on close at once without motion, otherwise once the exit animation ends.
  if (expanded && !mounted) setMounted(true);
  if (!expanded && !motion && mounted) setMounted(false);

  useEffect(() => {
    if (!motion) {
      progress.setValue(expanded ? 1 : 0);
      return;
    }
    const animation = expanded
      ? Animated.spring(progress, {
          toValue: 1,
          stiffness: 300,
          damping: 30,
          mass: 0.9,
          useNativeDriver: driver,
        })
      : Animated.timing(progress, {
          toValue: 0,
          duration: 180,
          easing: exit,
          useNativeDriver: driver,
        });
    animation.start(({ finished }) => {
      if (finished && !expanded) setMounted(false);
    });
    return () => animation.stop();
  }, [expanded, motion, progress]);

  const travel = progress.interpolate({ inputRange: [0, 1], outputRange: [64, 0] });
  const motionStyle = wide
    ? [
        { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) },
        { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
      ]
    : [{ translateY: travel }];

  return (
    <Modal
      transparent
      visible={mounted}
      animationType="none"
      onRequestClose={close}
      statusBarTranslucent
    >
      <Entrance.Provider value>
        <View
          aria-hidden={!expanded}
          pointerEvents={expanded ? 'auto' : 'none'}
          style={[s.overlay, wide && s.wideOverlay]}
        >
          <Animated.View
            style={[StyleSheet.absoluteFill, { backgroundColor: t.scrim, opacity: progress }]}
          >
            <Pressable
              accessible={false}
              tabIndex={-1}
              style={StyleSheet.absoluteFill}
              onPress={close}
            />
          </Animated.View>
          <Animated.View
            style={[
              s.sheet,
              wide && [s.popover, { top: insets.top + 60 }],
              {
                backgroundColor: t.canvas,
                boxShadow: t.lift,
                opacity: progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
                transform: motionStyle,
              },
            ]}
          >
            <SafeAreaView
              edges={wide ? [] : ['bottom', 'left', 'right']}
              accessibilityViewIsModal
              onAccessibilityEscape={close}
              style={{ flexShrink: 1 }}
            >
              {!wide && <View aria-hidden style={[s.handle, { backgroundColor: t.border }]} />}
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
                <View style={s.head}>
                  <Text
                    accessibilityRole="header"
                    style={[s.title, wide && s.popoverTitle, { color: t.ink }]}
                  >
                    Appearance
                  </Text>
                  <CloseButton label="Close appearance" onPress={close} />
                </View>
                <View style={s.appearance}>
                  <Text style={[s.detail, { color: t.muted }]}>
                    Follow the device, or keep Tvacha light or dark.
                  </Text>
                  <ThemeSwitch />
                </View>
                <View style={[s.divider, { borderColor: t.line }]}>
                  <Toggle
                    label="Journal sounds"
                    icon="book"
                    hint="A soft page turn between sections and a pencil tap when you save."
                    value={sounds.enabled}
                    onChange={sounds.choose}
                  />
                </View>
              </ScrollView>
            </SafeAreaView>
          </Animated.View>
        </View>
      </Entrance.Provider>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  wideOverlay: { justifyContent: 'flex-start', alignItems: 'flex-end' },
  popover: { position: 'absolute', right: 20, width: 360, borderRadius: 24, maxHeight: 420 },
  popoverTitle: { fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: 'hidden',
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 5,
    borderRadius: 3,
    marginTop: 10,
    opacity: 0.5,
  },
  content: { padding: 20, paddingBottom: 28, gap: 20 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 4,
  },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.8 },
  detail: { fontSize: 13, lineHeight: 18 },
  appearance: { gap: 10 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 16 },
});
