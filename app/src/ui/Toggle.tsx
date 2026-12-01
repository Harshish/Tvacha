import { Platform, StyleSheet, Switch, Text, View } from 'react-native';

import { usePalette } from '@/theme';

import { IconBadge } from './decor/IconBadge';
import type { IconName } from './Icon';
import { shared } from './styles';
import { Copy } from './Typography';

// Switch row with an icon badge, a label (its accessible name) and an optional hint.
export function Toggle({
  label,
  value,
  onChange,
  icon = 'bell',
  hint,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  icon?: IconName;
  hint?: string;
}) {
  const t = usePalette();
  return (
    <View style={s.toggle}>
      <IconBadge icon={icon} color={t.sky} size={40} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[shared.rowTitle, { color: t.ink }]}>{label}</Text>
        {hint && (
          <Copy small muted>
            {hint}
          </Copy>
        )}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: t.ink, false: t.line }}
        thumbColor={Platform.OS === 'android' ? t.surface : undefined}
        ios_backgroundColor={t.line}
      />
    </View>
  );
}

const s = StyleSheet.create({
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
