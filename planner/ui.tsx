import { useContext, type ReactNode } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, DisplayFace, navy, paper, white } from './brand';
import { usePressMotion } from './motion';

export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <SafeAreaView style={styles.page}><ScrollView contentContainerStyle={[styles.content, wide && { maxWidth: 1160 }]}
    keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}>{children}</ScrollView></SafeAreaView>;
}
export function Heading({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" style={[styles.heading, { fontFamily: useContext(DisplayFace) }]}>{children}</Text>;
}
export function Copy({ children }: { children: ReactNode }) { return <Text style={styles.copy}>{children}</Text>; }
export function Label({ children }: { children: ReactNode }) { return <Text style={styles.label}>{children}</Text>; }
export function Notice({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.notice}>{children}</Text>;
}
export function Card({ children }: { children: ReactNode }) { return <View style={styles.card}>{children}</View>; }
export function Row({ children }: { children: ReactNode }) { return <View style={styles.row}>{children}</View>; }

export function Button({ label, accessibilityLabel = label, onPress, disabled, selected, primary, nav }: {
  label: string; accessibilityLabel?: string; onPress: () => void; disabled?: boolean; selected?: boolean; primary?: 'add' | 'save'; nav?: boolean;
}) {
  const { scale, ...events } = usePressMotion();
  return <Animated.View style={{ maxWidth: '100%', transform: [{ scale }] }}><Pressable {...events} accessibilityRole="button"
    accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, nav && styles.nav, (selected || primary) && styles.active, pressed && { opacity: 0.8 }, disabled && styles.disabled]}>
    <Text style={[styles.buttonText, (selected || primary) && { color: white }]}>{selected && !nav ? '✓ ' : ''}{label}</Text>
    {primary && <Text style={styles.badge}>{primary === 'save' ? '✓' : '＋'}</Text>}
  </Pressable></Animated.View>;
}
export function Check({ label, checked, onPress, disabled }: {
  label: string; checked: boolean; onPress: () => void; disabled?: boolean;
}) {
  return <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked, disabled }}
    disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, { justifyContent: 'flex-start' }, pressed && { opacity: 0.8 }, disabled && styles.disabled]}>
    <Text style={[styles.box, checked && styles.active]}>{checked ? '✓' : ''}</Text>
    <Text style={[styles.buttonText, checked && { textDecorationLine: 'line-through' }]}>{label}</Text>
  </Pressable>;
}
export function Field({ label, value, onChange, multiline = false, maxLength = 120 }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean; maxLength?: number;
}) {
  return <View style={{ gap: 8 }}><Copy>{label}</Copy><TextInput accessibilityLabel={label} value={value} onChangeText={onChange}
    maxLength={maxLength} multiline={multiline} selectionColor={colors['sky-blue']} style={[styles.input, multiline && styles.multiline]} /></View>;
}
export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return <Row><Copy>{label}</Copy><Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: navy }} /></Row>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: paper },
  content: { width: '100%', maxWidth: 800, alignSelf: 'center', padding: 20, paddingBottom: 56, gap: 18 },
  heading: { fontSize: 32, fontWeight: '400', color: navy },
  copy: { fontSize: 16, lineHeight: 24, color: '#353e4e' },
  label: { fontSize: 12, lineHeight: 18, letterSpacing: 1.7, textTransform: 'uppercase', fontWeight: '700', color: navy },
  notice: { fontSize: 16, lineHeight: 24, color: navy, backgroundColor: white, padding: 16, borderLeftWidth: 3, borderColor: colors['burnt-orange'] },
  card: { gap: 12, padding: 20, borderRadius: 8, borderWidth: 1, borderColor: '#dddcd4', backgroundColor: white },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  button: { minHeight: 44, flexDirection: 'row', gap: 10, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16,
    paddingVertical: 8, borderRadius: 32, borderWidth: 1, borderColor: '#b5bfd0', backgroundColor: white },
  nav: { borderColor: 'transparent', paddingHorizontal: 12 }, active: { backgroundColor: navy, borderColor: navy }, disabled: { opacity: 0.5 },
  buttonText: { color: navy, fontSize: 15, fontWeight: '600', flexShrink: 1 },
  badge: { backgroundColor: white, color: navy, borderRadius: 12, width: 24, height: 24, lineHeight: 24, textAlign: 'center', fontWeight: '700' },
  box: { color: white, textAlign: 'center', width: 24, height: 24, borderWidth: 1, borderColor: navy, borderRadius: 8, lineHeight: 22 },
  input: { color: navy, backgroundColor: white, borderColor: '#8694ac', borderWidth: 1, borderRadius: 8, minHeight: 48, padding: 12, fontSize: 16 },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
});
