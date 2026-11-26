import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function Page({ children }: { children: ReactNode }) {
  return <SafeAreaView style={styles.page}>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}>
      {children}
    </ScrollView>
  </SafeAreaView>;
}

export function Heading({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" style={styles.heading}>{children}</Text>;
}

export function Copy({ children }: { children: ReactNode }) {
  return <Text style={styles.copy}>{children}</Text>;
}

export function Notice({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.notice}>{children}</Text>;
}

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function Row({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

export function Button({ label, onPress, disabled, selected }: {
  label: string; onPress: () => void; disabled?: boolean; selected?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled, selected }}
    disabled={disabled} onPress={onPress} style={[styles.button, selected && styles.selected, disabled && styles.disabled]}>
    <Text style={[styles.buttonText, selected && styles.selectedText]}>{label}</Text>
  </Pressable>;
}

export function Check({ label, checked, onPress, disabled }: {
  label: string; checked: boolean; onPress: () => void; disabled?: boolean;
}) {
  return <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked, disabled }}
    disabled={disabled} onPress={onPress} style={[styles.button, styles.check, disabled && styles.disabled]}>
    <Text style={styles.buttonText}>{checked ? '☑' : '☐'} {label}</Text>
  </Pressable>;
}

export function Field({ label, value, onChange, multiline = false, maxLength = 120 }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean; maxLength?: number;
}) {
  return <View style={styles.field}>
    <Copy>{label}</Copy>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange}
      maxLength={maxLength} multiline={multiline} style={[styles.input, multiline && styles.multiline]} />
  </View>;
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return <Row><Copy>{label}</Copy><Switch accessibilityLabel={label} value={value} onValueChange={onChange} /></Row>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f8f6f0' },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center', padding: 20, gap: 14 },
  heading: { fontSize: 26, fontWeight: '700', color: '#173830' },
  copy: { fontSize: 16, color: '#223831' },
  notice: { fontSize: 16, color: '#762f19', backgroundColor: '#f8e8de', padding: 12, borderRadius: 8 },
  card: { gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#d3ddd6', backgroundColor: '#fff' },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  button: { minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 13, paddingVertical: 6,
    borderRadius: 8, backgroundColor: '#e1ebe4' },
  check: { alignItems: 'flex-start' },
  selected: { backgroundColor: '#235746' },
  disabled: { opacity: 0.55 },
  buttonText: { color: '#173830', fontSize: 16, fontWeight: '600', flexShrink: 1, textAlign: 'center' },
  selectedText: { color: '#fff' },
  field: { gap: 5 },
  input: { color: '#223831', backgroundColor: '#fff', borderColor: '#7e9689', borderWidth: 1, borderRadius: 8,
    minHeight: 48, padding: 10, fontSize: 16 },
  multiline: { minHeight: 85, textAlignVertical: 'top' },
});
