import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Entrance, Reveal, useMotionEnabled } from '@/motion';
import { layout, tint, usePalette } from '@/theme';

import { Icon } from './Icon';
import { Heading } from './Typography';

// Bottom sheet for short tasks over the current screen. The card rises in; the scrim closes it.
export function Sheet({
  open,
  title,
  close,
  children,
}: {
  open: boolean;
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const t = usePalette();
  const motion = useMotionEnabled();
  return (
    <Modal
      transparent
      visible={open}
      animationType={motion ? 'fade' : 'none'}
      onRequestClose={close}
      statusBarTranslucent
    >
      <Entrance.Provider value>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={s.overlay}
        >
          <Pressable
            accessible={false}
            tabIndex={-1}
            style={[StyleSheet.absoluteFill, { backgroundColor: t.scrim }]}
            onPress={close}
          />
          <Reveal distance={32} style={[s.sheet, { backgroundColor: t.canvas, boxShadow: t.lift }]}>
            <SafeAreaView
              edges={['bottom', 'left', 'right']}
              accessibilityViewIsModal
              onAccessibilityEscape={close}
              style={{ flexShrink: 1 }}
            >
              <View aria-hidden style={[s.handle, { backgroundColor: t.border }]} />
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
                <View style={s.head}>
                  <View style={{ flex: 1 }}>
                    <Heading size="md">{title}</Heading>
                  </View>
                  <CloseButton label="Close" onPress={close} />
                </View>
                {children}
              </ScrollView>
            </SafeAreaView>
          </Reveal>
        </KeyboardAvoidingView>
      </Entrance.Provider>
    </Modal>
  );
}

// Round close button for sheets and popovers.
export function CloseButton({ label, onPress }: { label: string; onPress: () => void }) {
  const t = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [s.close, { backgroundColor: pressed ? tint(t.sky, 0.25) : t.fill }]}
    >
      <Icon name="close" size={18} strokeWidth={2} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '92%',
    width: '100%',
    maxWidth: layout.content,
    alignSelf: 'center',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: 'hidden',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    marginTop: 10,
    opacity: 0.5,
  },
  content: { padding: 20, paddingBottom: 28, gap: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  close: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
