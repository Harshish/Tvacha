import { Fragment, useEffect, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { tint, usePalette } from './brand';
import { Icon, type IconName } from './Icons';
import { LiveLogo } from './LogoMotion';
import { IconBadge } from './Ornaments';
import { themes, useThemePreference } from './Theme';
import { driver, Entrance, exit, Reveal, useMotionEnabled, usePressMotion, useTween } from './motion';
import { Button, Label, useScrollY } from './ui';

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

export function Masthead({ active, back, open, saving, title }: {
  active: Tab; back?: () => void; open: (tab: Tab) => void; saving: boolean; title: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { width } = useWindowDimensions();
  const wide = width >= wideNavigation;
  const { theme } = useThemePreference();
  const t = usePalette();
  const motion = useMotionEnabled();
  const scrollY = useScrollY();
  const [progress] = useState(() => new Animated.Value(0));
  const trigger = usePressMotion(0.95);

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
  const go = (tab: Tab) => { close(); open(tab); };
  const travel = progress.interpolate({ inputRange: [0, 1], outputRange: [wide ? 48 : 64, 0] });
  // Hairline under the bar fades in once content scrolls beneath it.
  const edge = scrollY.interpolate({ inputRange: [0, 24], outputRange: [0, 1], extrapolate: 'clamp' });

  // Compact title fades in once the screen's large title has scrolled away, as on iOS and Material top app bars.
  const compact = scrollY.interpolate({ inputRange: [56, 96], outputRange: [0, 1], extrapolate: 'clamp' });

  return <View style={{ backgroundColor: t.canvas, zIndex: 2 }}>
    {wide ? <View style={s.bar}>
      <LiveLogo height={28} busy={saving} />
      <View style={s.inline}>{destinations.map(([tab, label]) =>
        <InlineLink key={tab} label={label} current={active === tab} disabled={saving} onPress={() => open(tab)} />)}</View>
      <View style={s.actions}>
        {back && <Button label="Back" icon="back" variant="ghost" disabled={saving} onPress={back} />}
        <Animated.View style={{ transform: [{ scale: trigger.scale }] }}>
          <Pressable onPressIn={trigger.onPressIn} onPressOut={trigger.onPressOut} accessibilityRole="button" accessibilityLabel="Navigation menu"
            aria-expanded={expanded} disabled={saving} onPress={() => setExpanded(true)}
            style={({ pressed }) => [s.trigger, { backgroundColor: pressed ? tint(t.sky, 0.25) : t.fill, opacity: saving ? 0.5 : 1 }]}>
            <View aria-hidden style={s.lines}>{[16, 11].map((w, i) => <View key={i} style={[s.line, { width: w, backgroundColor: t.ink }]} />)}</View>
            <Text style={[s.triggerLabel, { color: t.ink }]}>Menu</Text>
          </Pressable>
        </Animated.View>
      </View>
    </View> : <View style={s.appBar}>
      <Animated.Text aria-hidden numberOfLines={1} style={[s.appTitle, { color: t.ink, opacity: compact }]}>{title}</Animated.Text>
      {back ? <BackButton disabled={saving} onPress={back} /> : <LiveLogo height={width < 360 ? 22 : 24} busy={saving} />}
      <RoundButton icon={themeIcons[theme]} label="Appearance" expanded={expanded} onPress={() => setExpanded(true)} />
    </View>}
    <Animated.View aria-hidden style={[s.edge, { backgroundColor: t.line, opacity: edge }]} />

    <Modal transparent visible={mounted} animationType="none" onRequestClose={close} statusBarTranslucent><Entrance.Provider value>
      <View aria-hidden={!expanded} pointerEvents={expanded ? 'auto' : 'none'} style={[s.overlay, wide && s.wideOverlay]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.scrim, opacity: progress }]}>
          <Pressable accessible={false} tabIndex={-1} style={StyleSheet.absoluteFill} onPress={close} />
        </Animated.View>
        <Animated.View style={[s.sheet, wide && s.drawer, { backgroundColor: t.canvas, boxShadow: t.lift,
          opacity: progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
          transform: [wide ? { translateX: travel } : { translateY: travel }] }]}>
          <SafeAreaView edges={wide ? ['top', 'bottom', 'right'] : ['bottom', 'left', 'right']}
            accessibilityViewIsModal onAccessibilityEscape={close} style={{ flexShrink: 1 }}>
            {!wide && <View aria-hidden style={[s.handle, { backgroundColor: t.border }]} />}
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.sheetContent}>
              <View style={s.sheetHead}>
                <Text accessibilityRole="header" style={[s.navTitle, { color: t.ink }]}>{wide ? 'Navigate' : 'Appearance'}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={wide ? 'Close navigation menu' : 'Close appearance'} onPress={close}
                  style={({ pressed }) => [s.close, { backgroundColor: pressed ? tint(t.sky, 0.25) : t.fill }]}>
                  <Icon name="close" size={18} strokeWidth={2} />
                </Pressable>
              </View>
              {wide ? <>
                <View style={[s.group, { backgroundColor: t.surface, boxShadow: t.shadow, borderColor: t.dark ? t.line : 'transparent' }]}>
                  {destinations.map(([tab, label, accent, detail], i) => <Fragment key={tab}>
                    {i > 0 && <View style={[s.separator, { backgroundColor: t.line }]} />}
                    <Reveal delay={60 + i * 35} axis="x" distance={14}>
                      <MenuItem label={label} detail={detail} icon={tab} color={t[accent]} current={active === tab} onPress={() => go(tab)} />
                    </Reveal>
                  </Fragment>)}
                </View>
                <Reveal delay={60 + destinations.length * 35} style={s.appearance}>
                  <Label>Appearance</Label>
                  <ThemeSwitch />
                </Reveal>
              </> : <View style={s.appearance}>
                <Text style={[s.itemDetail, { color: t.muted }]}>Follow the phone, or keep Tvacha light or dark.</Text>
                <ThemeSwitch />
              </View>}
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
  const { scale, ...events } = usePressMotion(0.92);
  return <Animated.View style={{ transform: [{ scale }] }}>
    <Pressable {...events} accessibilityRole="button" accessibilityLabel={label} aria-expanded={expanded} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [s.round, { backgroundColor: pressed ? tint(t.sky, 0.25) : t.fill }]}>
      <Icon name={icon} size={20} color={t.ink} />
    </Pressable>
  </Animated.View>;
}

/**
 * Bottom tab bar for phones. Thumb-reach destinations with icon + label, a tonal pill on the current tab
 * (the tab's accent on paper, a neutral ink tint on midnight, where gold turns muddy),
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
  return <View accessibilityRole="tablist" style={[s.tabBar, { backgroundColor: t.surface, borderTopColor: t.line,
    paddingBottom: Math.max(insets.bottom, 8), paddingLeft: insets.left, paddingRight: insets.right }]}>
    {destinations.map(([tab, label, accent]) => <TabItem key={tab} tab={tab} label={label} color={t[accent]}
      current={shown === tab} disabled={disabled} onPress={() => select(tab)} />)}
  </View>;
}

function TabItem({ tab, label, color, current, disabled, onPress }: {
  tab: Tab; label: string; color: string; current: boolean; disabled: boolean; onPress: () => void;
}) {
  const t = usePalette();
  const on = useTween(current ? 1 : 0, { duration: 280 });
  const { scale, ...events } = usePressMotion(0.9);
  return <Pressable {...events} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: current, disabled }}
    disabled={disabled} onPress={onPress} style={s.tab}>
    <Animated.View style={[s.tabIcon, { transform: [{ scale }] }]}>
      <Animated.View aria-hidden style={[StyleSheet.absoluteFill, s.tabPill, { backgroundColor: t.dark ? tint(t.ink, 0.18) : tint(color, t.wash + 0.25), opacity: on,
        transform: [{ scaleX: on.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]} />
      <Icon name={tab} size={22} color={current ? t.ink : t.muted} strokeWidth={current ? 2 : 1.6} />
    </Animated.View>
    <Text numberOfLines={1} style={[s.tabLabel, { color: current ? t.ink : t.muted, fontWeight: current ? '700' : '500' }]}>{label}</Text>
  </Pressable>;
}

function MenuItem({ label, detail, icon, color, current, onPress }: {
  label: string; detail: string; icon: Tab; color: string; current: boolean; onPress: () => void;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.98);
  return <Animated.View style={{ transform: [{ scale }] }}>
    <Pressable {...events} accessibilityRole="button" accessibilityLabel={label} accessibilityHint={detail} accessibilityState={{ selected: current }} onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.item, (pressed || hovered) && { backgroundColor: t.fill }]}>
      <IconBadge icon={icon} color={color} solid={current} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={[s.itemLabel, { color: t.ink }]}>{label}</Text>
        <Text style={[s.itemDetail, { color: t.muted }]}>{detail}</Text>
      </View>
      {current ? <View style={[s.current, { backgroundColor: tint(t.gold, t.wash + 0.2) }]}><Text style={[s.currentText, { color: t.ink }]}>Current</Text></View>
        : <Icon name="chevron" size={18} color={t.muted} />}
    </Pressable>
  </Animated.View>;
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
    {segment > 0 && <Animated.View aria-hidden style={[s.thumb, { width: segment, backgroundColor: t.surface, boxShadow: t.shadow,
      transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, segment] }) }] }]} />}
    {themes.map(option => {
      const selected = theme === option;
      return <Pressable key={option} accessibilityRole="button" accessibilityLabel={`${option} theme`} accessibilityState={{ selected }}
        onPress={() => choose(option)} style={[s.segment, selected && segment === 0 && { backgroundColor: t.surface }]}>
        <Icon name={themeIcons[option]} size={16} color={selected ? t.ink : t.muted} />
        <Text style={[s.segmentText, { color: selected ? t.ink : t.muted }]}>{option}</Text>
      </Pressable>;
    })}
  </View>;
}

function InlineLink({ label, current, disabled, onPress }: { label: string; current: boolean; disabled: boolean; onPress: () => void }) {
  const t = usePalette();
  const rule = useTween(current ? 1 : 0, { duration: 320 });
  return <Pressable accessibilityRole="link" accessibilityLabel={`${label} section`} accessibilityState={{ selected: current, disabled }}
    disabled={disabled} onPress={onPress} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [s.link, hovered && { backgroundColor: t.fill }]}>
    <Text style={[s.linkText, { color: current ? t.ink : t.muted }]}>{label}</Text>
    <Animated.View aria-hidden style={[s.linkRule, { backgroundColor: t.accent, transform: [{ scaleX: rule }] }]} />
  </Pressable>;
}

const s = StyleSheet.create({
  bar: { width: '100%', maxWidth: 1100, alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 10, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  edge: { height: StyleSheet.hairlineWidth * 2 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 1 },
  link: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6, borderRadius: 20, alignItems: 'center', gap: 6 },
  linkText: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  linkRule: { height: 2, width: 18, borderRadius: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  appBar: { minHeight: 52, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  appTitle: { position: 'absolute', left: 96, right: 96, textAlign: 'center', fontSize: 17, lineHeight: 22, fontWeight: '700', letterSpacing: -0.2 },
  back: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2, paddingRight: 8 },
  backText: { fontSize: 17, lineHeight: 22, fontWeight: '500' },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  tabBar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 },
  tabIcon: { width: 56, height: 30, alignItems: 'center', justifyContent: 'center' },
  tabPill: { borderRadius: 15 },
  tabLabel: { fontSize: 11.5, lineHeight: 14, letterSpacing: 0.1 },
  trigger: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 10 },
  lines: { gap: 4, alignItems: 'flex-start' }, line: { height: 2, borderRadius: 1 },
  triggerLabel: { fontSize: 15, fontWeight: '600' },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  wideOverlay: { alignItems: 'flex-end', justifyContent: 'flex-start' },
  sheet: { maxHeight: '92%', borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden' },
  drawer: { width: 400, height: '100%', maxHeight: '100%', borderTopLeftRadius: 32, borderBottomLeftRadius: 32, borderTopRightRadius: 0 },
  handle: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3, marginTop: 10, opacity: 0.5 },
  sheetContent: { padding: 20, paddingBottom: 28, gap: 20 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 4 },
  navTitle: { fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.8 },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  group: { borderRadius: 24, overflow: 'hidden', borderWidth: 1 },
  separator: { height: StyleSheet.hairlineWidth * 2, marginLeft: 74 },
  item: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12 },
  itemLabel: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  itemDetail: { fontSize: 13, lineHeight: 18 },
  current: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  currentText: { fontSize: 12, fontWeight: '700' },
  appearance: { gap: 10 },
  track: { flexDirection: 'row', padding: 4, borderRadius: 26 },
  thumb: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: 22 },
  segment: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 22 },
  segmentText: { fontSize: 14, fontWeight: '600' },
});
