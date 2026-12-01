import { useContext, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { FontsLoaded, radius, space, usePalette } from '@/theme';

// The few building blocks every screen uses.

export function Heading({ children, size = 'lg' }: { children: ReactNode; size?: 'lg' | 'md' }) {
  const t = usePalette();
  const handwritten = useContext(FontsLoaded) && size === 'lg';
  return (
    <Text
      accessibilityRole="header"
      style={[
        size === 'lg' ? s.headingLg : s.headingMd,
        { color: t.ink },
        handwritten && { fontFamily: 'Kalam', fontWeight: '400' },
      ]}
    >
      {children}
    </Text>
  );
}

export function Copy({ children, muted }: { children: ReactNode; muted?: boolean }) {
  const t = usePalette();
  return <Text style={[s.copy, { color: muted ? t.muted : t.body }]}>{children}</Text>;
}

export function Button({
  label,
  onPress,
  primary,
  disabled,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  const t = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        { backgroundColor: primary ? t.ink : t.fill },
        pressed && { opacity: 0.8 },
        disabled && { opacity: 0.4 },
      ]}
    >
      <Text style={[s.buttonText, { color: primary ? t.onInk : t.ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children }: { children: ReactNode }) {
  const t = usePalette();
  return (
    <View
      style={[
        s.card,
        {
          backgroundColor: t.surface,
          borderColor: t.dark ? t.line : 'transparent',
          boxShadow: t.shadow,
        },
      ]}
    >
      {children}
    </View>
  );
}

// A tappable row with a title and an optional detail line.
export function ListRow({
  title,
  detail,
  onPress,
}: {
  title: string;
  detail?: string;
  onPress: () => void;
}) {
  const t = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        s.row,
        { borderColor: t.line },
        pressed && { backgroundColor: t.fill },
      ]}
    >
      <Text style={[s.rowTitle, { color: t.ink }]}>{title}</Text>
      {!!detail && <Copy muted>{detail}</Copy>}
    </Pressable>
  );
}

// Labelled text input; the label is also its accessible name.
export function Field({
  label,
  value,
  onChange,
  multiline,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  placeholder?: string;
}) {
  const t = usePalette();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[s.label, { color: t.muted }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={t.muted}
        multiline={multiline}
        keyboardAppearance={t.dark ? 'dark' : 'light'}
        style={[
          s.input,
          { backgroundColor: t.fill, color: t.body },
          multiline && s.multiline,
          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
        ]}
      />
    </View>
  );
}

export const Row = ({ children }: { children: ReactNode }) => (
  <View style={s.buttons}>{children}</View>
);

const s = StyleSheet.create({
  headingLg: { fontSize: 32, lineHeight: 42, fontWeight: '700' },
  headingMd: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  copy: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  button: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderRadius: radius.pill,
  },
  buttonText: { fontSize: 15, fontWeight: '600' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  card: { gap: space.md, padding: 20, borderRadius: radius.card, borderWidth: 1 },
  row: { paddingVertical: space.md, gap: 2, borderBottomWidth: StyleSheet.hairlineWidth },
  rowTitle: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  input: {
    borderRadius: radius.lg,
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
  },
  multiline: { minHeight: 120, textAlignVertical: 'top' },
});
