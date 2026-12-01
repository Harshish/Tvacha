import { useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, radius, usePalette } from '@/theme';

import { Icon, type IconName } from './Icon';

// Labelled text input. The label is also its accessible name.
export function Field({
  label,
  value,
  onChange,
  multiline = false,
  maxLength = 120,
  icon,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  maxLength?: number;
  icon?: IconName;
  placeholder?: string;
}) {
  const t = usePalette();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6, flexGrow: 1 }}>
      <Text style={[s.label, { color: t.muted }]}>{label}</Text>
      <View
        style={[
          s.input,
          {
            backgroundColor: focused ? t.surface : t.fill,
            borderColor: focused ? t.ink : 'transparent',
          },
        ]}
      >
        {icon && (
          <View style={s.icon}>
            <Icon name={icon} size={18} color={focused ? t.ink : t.muted} />
          </View>
        )}
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={t.muted}
          maxLength={maxLength}
          multiline={multiline}
          selectionColor={colors['sky-blue']}
          keyboardAppearance={t.dark ? 'dark' : 'light'}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            s.text,
            { color: t.body },
            multiline && s.multiline,
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
          ]}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  input: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1.5,
    borderRadius: radius.lg,
    minHeight: 52,
  },
  icon: { paddingLeft: 14, paddingTop: 15 },
  text: { flex: 1, minHeight: 49, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16 },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
});
