import { useState } from 'react';
import { Animated, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LiveLogo } from '@/brand/LiveLogo';
import { layout, tint, usePalette } from '@/theme';
import { Button, Feather, useScrollY } from '@/ui';

import { destinations, type Tab } from '../routes';
import { AppearanceMenu } from './AppearanceMenu';
import { BackButton, RoundButton } from './BarButtons';
import { InlineLink } from './InlineLink';

const frost =
  Platform.OS === 'web' ? ({ backdropFilter: 'blur(18px) saturate(1.4)' } as object) : undefined;
// Below this width the inline links tighten.
const compactLinks = 1000;

// Top bar. Phones: logo on tab roots, chevron Back in detail views, and the Appearance button. Wide windows add
// inline section links. Clear paper at rest, with a quiet page curve below the navigation. Once content
// scrolls beneath, a frosted paper backdrop fades in for legibility: blurred on the web, near-opaque on phones.
export function Masthead({
  active,
  back,
  open,
}: {
  active: Tab;
  back?: () => void;
  open: (tab: Tab) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const { width } = useWindowDimensions();
  const wide = width >= layout.wideNavigation;
  const t = usePalette();
  const scrollY = useScrollY();
  const insets = useSafeAreaInsets();
  // The frosted backdrop and its soft lower edge fade in once content scrolls beneath the bar.
  const edge = scrollY.interpolate({
    inputRange: [0, 24],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const appearance = (
    <RoundButton
      icon="settings"
      label="Appearance"
      expanded={expanded}
      onPress={() => setExpanded(true)}
    />
  );

  return (
    <View style={{ paddingTop: insets.top }}>
      <Animated.View
        aria-hidden
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          frost,
          { backgroundColor: tint(t.canvas, frost ? 0.72 : 0.94), opacity: edge },
        ]}
      />
      {wide ? (
        <View style={s.bar}>
          <LiveLogo height={30} />
          <View style={[s.inline, { backgroundColor: t.surface }]}>
            {destinations.map(([tab, label]) => (
              <InlineLink
                key={tab}
                tab={tab}
                label={label}
                compact={width < compactLinks}
                current={active === tab}
                onPress={() => open(tab)}
              />
            ))}
          </View>
          <View style={s.actions}>
            {back && <Button label="Back" icon="back" variant="ghost" onPress={back} />}
            {appearance}
          </View>
        </View>
      ) : (
        <View style={s.appBar}>
          {back ? <BackButton onPress={back} /> : <LiveLogo height={width < 360 ? 24 : 28} />}
          {appearance}
        </View>
      )}
      {/* No hairline: the frost feathers into the content instead. */}
      <Animated.View
        aria-hidden
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: edge }]}
      >
        <Feather
          id="masthead-feather"
          color={t.canvas}
          opacity={frost ? 0.72 : 0.94}
          toward="down"
          height={10}
        />
      </Animated.View>
      <AppearanceMenu expanded={expanded} wide={wide} close={() => setExpanded(false)} />
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    minHeight: layout.barHeight.wide,
    width: '100%',
    maxWidth: layout.wide,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 3,
    borderRadius: 28,
    flexShrink: 1,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  appBar: {
    minHeight: layout.barHeight.phone,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
