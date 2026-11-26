import { useEffect, useState } from 'react';
import { Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { tint, usePalette, type Theme } from './brand';
import { Icon, type IconName } from './Icons';
import { LiveLogo } from './LogoMotion';
import { themes, useThemePreference } from './Theme';
import { driver, Entrance, exit, useMotionEnabled, usePressMotion, useTween } from './motion';
import { Feather } from './Ornaments';
import { Button, Toggle, useScrollY } from './ui';
import { useJournalSounds } from './JournalSounds';

type Accent = 'gold' | 'accent' | 'sage' | 'sky' | 'sand';
const destinations = [
  ['today', 'Today', 'gold', 'Agenda and progress'],
  ['routines', 'Routines', 'accent', 'Steps, days and times'],
  ['recipes', 'Recipes', 'sage', 'Personal preparations'],
  ['shopping', 'Shopping', 'sky', 'Ingredients to pick up'],
  ['history', 'History', 'sand', 'Completed and skipped'],
] as const satisfies readonly (readonly [string, string, Accent, string])[];
export type Tab = typeof destinations[number][0];
const themeIcons: Record<typeof themes[number], IconName> = { System: 'system', Light: 'sun', Dark: 'moon' };
// Phones get native navigation (top bar + bottom tabs); wider windows keep inline links and the side drawer.
export const wideNavigation = 760;
export const useWideNavigation = () => useWindowDimensions().width >= wideNavigation;
// Selected segment: white on paper; on midnight a pale-ink tint, since a dark card on a dark track barely reads.
const selection = (t: Theme) => t.dark ? tint(t.ink, 0.22) : t.surface;
const frost = Platform.OS === 'web' ? { backdropFilter: 'blur(18px) saturate(1.4)' } as object : undefined;

export function Masthead({ active, back, open, saving }: {
  active: Tab; back?: () => void; open: (tab: Tab) => void; saving: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { width } = useWindowDimensions();
  const wide = width >= wideNavigation;
  const { theme } = useThemePreference();
  const sounds = useJournalSounds();
  const t = usePalette();
  const motion = useMotionEnabled();
  const scrollY = useScrollY();
  const [progress] = useState(() => new Animated.Value(0));
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (expanded) setMounted(true);
    if (!motion) { progress.setValue(expanded ? 1 : 0); if (!expanded) setMounted(false); return; }
    const animation = expanded
      ? Animated.spring(progress, { toValue: 1, stiffness: 300, damping: 30, mass: 0.9, useNativeDriver: driver })
      : Animated.timing(progress, { toValue: 0, duration: 180, easing: exit, useNativeDriver: driver });
    animation.start(({ finished }) => { if (finished && !expanded) setMounted(false); });
    return () => animation.stop();
  }, [expanded, motion, progress]);

  const close = () => setExpanded(false);
  const travel = progress.interpolate({ inputRange: [0, 1], outputRange: [64, 0] });
  // The frosted backdrop and its soft lower edge fade in once content scrolls beneath the bar.
  const edge = scrollY.interpolate({ inputRange: [0, 24], outputRange: [0, 1], extrapolate: 'clamp' });

  // Transparent at rest so the page (and Today's colour splash) runs up behind it. Once content scrolls beneath,
  // a frosted paper backdrop fades in for legibility: blurred on the web, near-opaque on phones (no native blur here).
  return <View style={{ paddingTop: insets.top }}>
    <Animated.View aria-hidden pointerEvents="none" style={[StyleSheet.absoluteFill, frost, { backgroundColor: tint(t.canvas, frost ? 0.72 : 0.94), opacity: edge }]} />
    {wide ? <View style={s.bar}>
      <LiveLogo height={28} busy={saving} />
      <View style={s.inline}>{destinations.map(([tab, label, accent]) =>
        <InlineLink key={tab} tab={tab} label={label} color={t[accent]} compact={width < 1000} current={active === tab} disabled={saving}
          onPress={() => open(tab)} />)}</View>
      <View style={s.actions}>
        {back && <Button label="Back" icon="back" variant="ghost" disabled={saving} onPress={back} />}
        <RoundButton icon={themeIcons[theme]} label="Appearance" expanded={expanded} onPress={() => setExpanded(true)} />
      </View>
    </View> : <View style={s.appBar}>
      {back ? <BackButton disabled={saving} onPress={back} /> : <LiveLogo height={width < 360 ? 22 : 24} busy={saving} />}
      <RoundButton icon={themeIcons[theme]} label="Appearance" expanded={expanded} onPress={() => setExpanded(true)} />
    </View>}
    {/* No hairline: the frost feathers into the content instead. */}
    <Animated.View aria-hidden pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: edge }]}>
      <Feather id="masthead-feather" color={t.canvas} opacity={frost ? 0.72 : 0.94} toward="down" height={18} />
    </Animated.View>

    <Modal transparent visible={mounted} animationType="none" onRequestClose={close} statusBarTranslucent><Entrance.Provider value>
      <View aria-hidden={!expanded} pointerEvents={expanded ? 'auto' : 'none'} style={[s.overlay, wide && s.wideOverlay]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.scrim, opacity: progress }]}>
          <Pressable accessible={false} tabIndex={-1} style={StyleSheet.absoluteFill} onPress={close} />
        </Animated.View>
        {/* Phones: a bottom sheet. Wide windows: a small popover under the Appearance button (navigation is inline). */}
        <Animated.View style={[s.sheet, wide && [s.popover, { top: insets.top + 60 }], { backgroundColor: t.canvas, boxShadow: t.lift,
          opacity: progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
          transform: wide ? [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) },
            { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] : [{ translateY: travel }] }]}>
          <SafeAreaView edges={wide ? [] : ['bottom', 'left', 'right']}
            accessibilityViewIsModal onAccessibilityEscape={close} style={{ flexShrink: 1 }}>
            {!wide && <View aria-hidden style={[s.handle, { backgroundColor: t.border }]} />}
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.sheetContent}>
              <View style={s.sheetHead}>
                <Text accessibilityRole="header" style={[s.navTitle, wide && s.popoverTitle, { color: t.ink }]}>Appearance</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Close appearance" onPress={close}
                  style={({ pressed }) => [s.close, { backgroundColor: pressed ? tint(t.sky, 0.25) : t.fill }]}>
                  <Icon name="close" size={18} strokeWidth={2} />
                </Pressable>
              </View>
              <View style={s.appearance}>
                <Text style={[s.itemDetail, { color: t.muted }]}>Follow the device, or keep Tvacha light or dark.</Text>
                <ThemeSwitch />
              </View>
              <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line, paddingTop: 16 }}>
                <Toggle label="Journal sounds" icon="book" hint="A soft page turn between sections and a pencil tap when you save." value={sounds.enabled} onChange={sounds.choose} />
              </View>
            </ScrollView>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Entrance.Provider></Modal>
  </View>;
}

// iOS-style back: chevron and word, tinted ink, 44 pt target.
function BackButton({ onPress, disabled }: { onPress: () => void; disabled: boolean }) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.94);
  return <Animated.View style={{ transform: [{ scale }] }}>
    <Pressable {...events} accessibilityRole="button" accessibilityLabel="Back" disabled={disabled} onPress={onPress} hitSlop={8}
      style={({ pressed }) => [s.back, { opacity: disabled ? 0.5 : pressed ? 0.6 : 1 }]}>
      <Icon name="back" size={24} strokeWidth={2.2} color={t.ink} />
      <Text style={[s.backText, { color: t.ink }]}>Back</Text>
    </Pressable>
  </Animated.View>;
}

function RoundButton({ icon, label, expanded, onPress }: { icon: IconName; label: string; expanded: boolean; onPress: () => void }) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion();
  return <Animated.View style={{ transform: [{ scale }] }}>
    <Pressable {...events} accessibilityRole="button" accessibilityLabel={label} aria-expanded={expanded} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [s.round, { backgroundColor: pressed ? tint(t.sky, 0.25) : t.fill }]}>
      <Icon name={icon} size={20} color={t.ink} />
    </Pressable>
  </Animated.View>;
}

/**
 * Bottom tab bar for phones. Thumb-reach destinations with icon + label, a tonal pill on the current tab
 * in the tab's accent (a strong wash under ink on paper; a faint wash under the bright accent itself on midnight),
 * a selection haptic on change, and the home-indicator inset painted in the bar colour.
 * Tapping the current tab returns to its root, as native tab bars do.
 */
export function TabBar({ active, open, disabled }: { active: Tab; open: (tab: Tab) => void; disabled: boolean }) {
  const t = usePalette();
  const insets = useSafeAreaInsets();
  // Optimistic selection: the pill moves on the urgent render; `open` renders the screen as a transition.
  const [pending, setPending] = useState<Tab>();
  useEffect(() => setPending(undefined), [active]);
  const shown = pending ?? active;
  const select = (tab: Tab) => {
    if (tab !== shown) void Haptics.selectionAsync().catch(() => {});
    setPending(tab);
    open(tab);
  };
  // Painted in the page's own paper with no top border; a soft feather fades the content into it.
  return <View accessibilityRole="tablist" style={[s.tabBar, { backgroundColor: t.canvas,
    paddingBottom: Math.max(insets.bottom, 8), paddingLeft: insets.left, paddingRight: insets.right }]}>
    <Feather id="tabbar-feather" color={t.canvas} toward="up" height={20} />
    {destinations.map(([tab, label, accent]) => <TabItem key={tab} tab={tab} label={label} color={t[accent]}
      current={shown === tab} disabled={disabled} onPress={() => select(tab)} />)}
  </View>;
}

function TabItem({ tab, label, color, current, disabled, onPress }: {
  tab: Tab; label: string; color: string; current: boolean; disabled: boolean; onPress: () => void;
}) {
  const t = usePalette();
  const on = useTween(current ? 1 : 0, { duration: 180, mount: false });
  const { scale, ...events } = usePressMotion();
  // Paper: indigo ink on a strong wash. Midnight: the bright dark-palette accent on a faint wash of itself,
  // since a strong wash of gold or orange over midnight turns muddy.
  const selected = t.dark ? color : t.ink;
  return <Pressable {...events} accessibilityRole="tab" accessibilityLabel={label} aria-selected={current} accessibilityState={{ selected: current, disabled }}
    disabled={disabled} onPress={onPress} style={s.tab}>
    <Animated.View style={[s.tabIcon, { transform: [{ scale }] }]}>
      <Animated.View aria-hidden style={[StyleSheet.absoluteFill, s.tabPill, { backgroundColor: tint(color, t.dark ? 0.22 : t.wash + 0.25), opacity: on,
        transform: [{ scaleX: on.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) }] }]} />
      <Icon name={tab} size={22} color={current ? selected : t.muted} strokeWidth={current ? 2 : 1.75} />
    </Animated.View>
    <Text numberOfLines={1} style={[s.tabLabel, { color: current ? selected : t.muted, fontWeight: current ? '700' : '500' }]}>{label}</Text>
  </Pressable>;
}

// Segmented theme switch. The thumb slides once the track has been measured.
function ThemeSwitch() {
  const t = usePalette();
  const motion = useMotionEnabled();
  const { theme, choose } = useThemePreference();
  const index = themes.indexOf(theme);
  const [segment, setSegment] = useState(0);
  const [x] = useState(() => new Animated.Value(index));
  useEffect(() => {
    if (!motion) { x.setValue(index); return; }
    Animated.spring(x, { toValue: index, stiffness: 320, damping: 28, mass: 0.8, useNativeDriver: driver }).start();
  }, [index, motion, x]);
  return <View onLayout={e => setSegment((e.nativeEvent.layout.width - 8) / themes.length)} style={[s.track, { backgroundColor: t.fill }]}>
    {segment > 0 && <Animated.View aria-hidden style={[s.thumb, { width: segment, backgroundColor: selection(t), boxShadow: t.shadow,
      transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, segment] }) }] }]} />}
    {themes.map(option => {
      const selected = theme === option;
      return <Pressable key={option} accessibilityRole="button" accessibilityLabel={`${option} theme`} accessibilityState={{ selected }}
        onPress={() => choose(option)} style={[s.segment, selected && segment === 0 && { backgroundColor: selection(t) }]}>
        <Icon name={themeIcons[option]} size={16} color={selected ? t.ink : t.muted} />
        <Text style={[s.segmentText, { color: selected ? t.ink : t.muted }]}>{option}</Text>
      </Pressable>;
    })}
  </View>;
}

// Top link for wide windows: the section's icon and label. Hover washes in the section's colour and lifts and tips
// the icon; the current section keeps the wash, a bold label and an accent rule beneath.
function InlineLink({ tab, label, color, compact, current, disabled, onPress }: {
  tab: Tab; label: string; color: string; compact: boolean; current: boolean; disabled: boolean; onPress: () => void;
}) {
  const t = usePalette();
  const [hovered, setHovered] = useState(false);
  const wash = useTween(current ? 1 : hovered ? 0.6 : 0, { duration: 220 });
  const tip = useTween(hovered && !current ? 1 : 0, { duration: 180 });
  const rule = useTween(current ? 1 : 0, { duration: 320 });
  const { scale, ...events } = usePressMotion(0.94);
  const on = current || hovered;
  return <Pressable {...events} onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)} accessibilityRole="link"
    accessibilityLabel={`${label} section`} accessibilityState={{ selected: current, disabled }} disabled={disabled} onPress={onPress}
    style={[s.link, compact && s.linkCompact]}>
    <Animated.View aria-hidden style={[StyleSheet.absoluteFill, s.linkPill, { backgroundColor: tint(color, t.dark ? 0.2 : t.wash + 0.12), opacity: wash,
      transform: [{ scale: wash.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }]} />
    <Animated.View style={[s.linkBody, { transform: [{ scale }] }]}>
      <Animated.View style={{ transform: [{ translateY: tip.interpolate({ inputRange: [0, 1], outputRange: [0, -1] }) },
        { rotate: tip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-3deg'] }) }] }}>
        <Icon name={tab} size={18} color={on ? (t.dark ? color : t.ink) : t.muted} strokeWidth={current ? 2 : 1.7} />
      </Animated.View>
      <Text numberOfLines={1} style={[s.linkText, compact && s.linkTextCompact, { color: on ? t.ink : t.muted, fontWeight: current ? '700' : '600' }]}>{label}</Text>
    </Animated.View>
    <Animated.View aria-hidden style={[s.linkRule, { backgroundColor: t.dark ? color : t.accent, transform: [{ scaleX: rule }] }]} />
  </Pressable>;
}

const s = StyleSheet.create({
  bar: { width: '100%', maxWidth: 1100, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 10, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 1 },
  link: { paddingHorizontal: 14, paddingTop: 9, paddingBottom: 9, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  linkCompact: { paddingHorizontal: 10 },
  linkPill: { borderRadius: 20 },
  linkBody: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  linkText: { fontSize: 15, lineHeight: 20 },
  linkTextCompact: { fontSize: 14 },
  linkRule: { position: 'absolute', bottom: 2, height: 2, width: 16, borderRadius: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  appBar: { minHeight: 52, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2, paddingRight: 8 },
  backText: { fontSize: 17, lineHeight: 22, fontWeight: '500' },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  tabBar: { flexDirection: 'row', paddingTop: 6 },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 },
  tabIcon: { width: 56, height: 30, alignItems: 'center', justifyContent: 'center' },
  tabPill: { borderRadius: 15 },
  tabLabel: { fontSize: 11.5, lineHeight: 14, letterSpacing: 0.1 },



  overlay: { flex: 1, justifyContent: 'flex-end' },
  wideOverlay: { justifyContent: 'flex-start', alignItems: 'flex-end' },
  popover: { position: 'absolute', right: 20, width: 360, borderRadius: 24, maxHeight: 420 },
  popoverTitle: { fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },

  sheet: { maxHeight: '92%', borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden' },

  handle: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3, marginTop: 10, opacity: 0.5 },
  sheetContent: { padding: 20, paddingBottom: 28, gap: 20 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 4 },
  navTitle: { fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.8 },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },




  itemDetail: { fontSize: 13, lineHeight: 18 },


  appearance: { gap: 10 },
  track: { flexDirection: 'row', padding: 4, borderRadius: 26 },
  thumb: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: 22 },
  segment: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 22 },
  segmentText: { fontSize: 14, fontWeight: '600' },
});
