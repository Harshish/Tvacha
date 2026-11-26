import { Children, createContext, Fragment, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  Animated, type FlatListProps, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Switch, Text, TextInput, View,
  type StyleProp, type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';
import { colors, radius, space, tint, useHandwriting, usePalette } from './brand';
import { BotanicalMargins } from './BotanicalMargins';
import { Icon, type IconName } from './Icons';
import { IconBadge } from './Ornaments';
import { driver, Entrance, Reveal, useMotionEnabled, usePop, usePressMotion } from './motion';

const ScrollY = createContext<Animated.Value>(new Animated.Value(0));
export const useScrollY = () => useContext(ScrollY);
const PageScroll = createContext<(enabled: boolean) => void>(() => {});
export const usePageScroll = () => useContext(PageScroll);
// Height of the floating header. A bleed section can extend up by this much to run behind it.
const HeaderInset = createContext(0);
export const useHeaderInset = () => useContext(HeaderInset);

// `bleed` drops the page padding so screens can stack full-width colour sections.
// `footer` (the phone tab bar) sits below the scroll area and paints its own bottom inset; `overlay` floats above the content.
// `header` floats over the top of the content, which starts below it and scrolls beneath it; the header paints the top inset.
export function Page<T>({ children, wide, bleed, header, overlay, footer, list, contentKey }: {
  children: ReactNode; wide?: boolean; bleed?: boolean; header?: ReactNode; overlay?: ReactNode; footer?: ReactNode; contentKey?: string;
  list?: Pick<FlatListProps<T>, 'data' | 'renderItem' | 'keyExtractor'>;
}) {
  const t = usePalette();
  const insets = useSafeAreaInsets();
  const [y] = useState(() => new Animated.Value(0));
  const [scrollEnabled, setScrollEnabled] = useState(true);
  // Estimate until the header reports its height, so content never starts under it.
  const [top, setTop] = useState(header ? insets.top + 52 : 0);
  useEffect(() => { y.setValue(0); }, [contentKey, y]);
  useThemedScrollbars(t);
  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: driver });
  const content = [bleed ? styles.bleed : [styles.content, wide && styles.wide], { paddingTop: top + (bleed ? 0 : space.md) }];
  const List = Animated.FlatList as unknown as (props: FlatListProps<T> & { onScroll: unknown }) => ReactNode;
  const edges: Edge[] = ['left', 'right', ...(header ? [] : ['top'] as const), ...(footer ? [] : ['bottom'] as const)];
  return <ScrollY.Provider value={y}><HeaderInset.Provider value={top}><SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: t.canvas }}>
    <StatusBar barStyle={t.dark ? 'light-content' : 'dark-content'} />
    {/* Full-bleed screens (Today) place their own art per section. */}
    {!bleed && <BotanicalMargins />}
    <View style={{ flex: 1 }}>
    {list ? <List key={contentKey} {...list} onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[content, { gap: 0 }]}
      scrollIndicatorInsets={{ top }} indicatorStyle={t.dark ? 'white' : 'black'} initialNumToRender={10} maxToRenderPerBatch={8} windowSize={7} removeClippedSubviews={Platform.OS === 'android'}
      ItemSeparatorComponent={RowSeparator} ListHeaderComponent={<View style={styles.section}>{children}</View>} />
      : <Animated.ScrollView key={contentKey} scrollEnabled={scrollEnabled} onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={content}
        scrollIndicatorInsets={{ top }} indicatorStyle={t.dark ? 'white' : 'black'} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}><PageScroll.Provider value={setScrollEnabled}>{children}</PageScroll.Provider></Animated.ScrollView>}
    {header && <View style={styles.header} pointerEvents="box-none" onLayout={e => setTop(e.nativeEvent.layout.height)}>{header}</View>}
    {overlay}
    </View>
    {footer}
  </SafeAreaView></HeaderInset.Provider></ScrollY.Provider>;
}
// Web scrollbars in the theme: a thin, rounded ink-tinted thumb on a clear track, so the bar sits on the paper
// rather than in a grey gutter. Phones keep native indicators, set to suit light or dark.
function useThemedScrollbars(t: ReturnType<typeof usePalette>) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const thumb = tint(t.ink, t.dark ? 0.28 : 0.22);
    const hover = tint(t.ink, t.dark ? 0.45 : 0.38);
    let style = document.getElementById('tvacha-scrollbars');
    if (!style) {
      style = document.createElement('style');
      style.id = 'tvacha-scrollbars';
      document.head.appendChild(style);
    }
    style.textContent = `* { scrollbar-width: thin; scrollbar-color: ${thumb} transparent; }
*::-webkit-scrollbar { width: 10px; height: 10px; background: transparent; }
*::-webkit-scrollbar-track { background: transparent; }
*::-webkit-scrollbar-thumb { background: ${thumb}; background-clip: content-box; border: 3px solid transparent; border-radius: 10px; }
*::-webkit-scrollbar-thumb:hover { background: ${hover}; background-clip: content-box; }
*::-webkit-scrollbar-corner { background: transparent; }`;
  }, [t.ink, t.dark]);
}

function RowSeparator() {
  const t = usePalette();
  return <View style={{ backgroundColor: t.surface }}><View style={[styles.separator, { backgroundColor: t.line }]} /></View>;
}

// Full-width band with centred, padded content.
export function Section({ children, band, style }: { children: ReactNode; band?: string; style?: StyleProp<ViewStyle> }) {
  return <View style={{ backgroundColor: band }}><View style={[styles.sectionInner, style]}>{children}</View></View>;
}

const headingSizes = { xl: [36, 48, -1], lg: [28, 38, -0.6], md: [22, 28, -0.4], sm: [18, 24, -0.2] } as const;
export function Heading({ children, size = 'lg', color }: { children: ReactNode; size?: keyof typeof headingSizes; color?: string }) {
  const [fontSize, lineHeight, letterSpacing] = headingSizes[size];
  const t = usePalette();
  const handwriting = useHandwriting();
  return <Text accessibilityRole="header" style={[styles.heading, { fontSize, lineHeight, letterSpacing, color: color ?? t.ink }, (size === 'xl' || size === 'lg') && handwriting]}>{children}</Text>;
}
export function Copy({ children, muted, small }: { children: ReactNode; muted?: boolean; small?: boolean }) {
  const t = usePalette();
  return <Text style={[styles.copy, small && styles.small, { color: muted ? t.muted : t.body }]}>{children}</Text>;
}
export function Label({ children, icon, color }: { children: ReactNode; icon?: IconName; color?: string }) {
  const t = usePalette();
  const text = <Text style={[styles.label, { color: color ?? t.ink }]}>{children}</Text>;
  return icon ? <View style={styles.labelRow}><Icon name={icon} size={15} color={color} />{text}</View> : text;
}
export function Notice({ children, tone = 'warn' }: { children: ReactNode; tone?: 'warn' | 'info' }) {
  const t = usePalette();
  const accent = tone === 'warn' ? t.accent : t.sky;
  return <View style={[styles.notice, { backgroundColor: tint(accent, t.dark ? 0.14 : 0.1) }]}>
    <Icon name={tone === 'warn' ? 'alert' : 'leaf'} size={20} color={t.ink} />
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.copy, styles.noticeText, { color: t.body }]}>{children}</Text>
  </View>;
}
export function Card({ children, style, flush }: { children: ReactNode; style?: StyleProp<ViewStyle>; flush?: boolean }) {
  const t = usePalette();
  return <View style={[styles.card, flush && styles.flush, { backgroundColor: t.surface, borderColor: t.dark ? t.line : 'transparent', boxShadow: t.shadow }, style]}>{children}</View>;
}
export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) { return <View style={[styles.row, style]}>{children}</View>; }

// Grouped list: one card, rows divided by inset hairlines.
export function List({ children }: { children: ReactNode }) {
  const t = usePalette();
  const rows = Children.toArray(children).filter(Boolean);
  return <Card flush>{rows.map((row, i) => <Fragment key={i}>
    {i > 0 && <View style={[styles.separator, { backgroundColor: t.line }]} />}{row}
  </Fragment>)}</Card>;
}

export function ListRow({ icon, color, title, detail, onPress, accessibilityLabel = title, accessibilityHint, trailing, solid }: {
  icon: IconName; color: string; title: string; detail?: ReactNode; onPress: () => void; accessibilityLabel?: string;
  accessibilityHint?: string; trailing?: ReactNode; solid?: boolean;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.985);
  return <Animated.View style={{ transform: [{ scale }] }}><Pressable {...events} accessibilityRole="button" accessibilityLabel={accessibilityLabel}
    accessibilityHint={accessibilityHint} onPress={onPress}
    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.listRow, (pressed || hovered) && { backgroundColor: t.fill }]}>
    <IconBadge icon={icon} color={color} solid={solid} />
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={[styles.rowTitle, { color: t.ink }]}>{title}</Text>
      {typeof detail === 'string' ? <Copy small muted>{detail}</Copy> : detail}
    </View>
    {trailing ?? <Icon name="chevron" size={18} color={t.muted} />}
  </Pressable></Animated.View>;
}

type Variant = 'solid' | 'tonal' | 'accent' | 'ghost';
export function Button({ label, accessibilityLabel = label, onPress, disabled, selected, primary, icon, variant, block, trailing }: {
  label: string; accessibilityLabel?: string; onPress: () => void; disabled?: boolean; selected?: boolean; primary?: 'add' | 'save';
  icon?: IconName; variant?: Variant; block?: boolean; trailing?: IconName;
}) {
  const { scale, ...events } = usePressMotion();
  const t = usePalette();
  const kind: Variant = selected || primary ? 'solid' : variant ?? 'tonal';
  const lead = selected ? 'check' : icon ?? (primary === 'save' ? 'check' : primary === 'add' ? 'plus' : undefined);
  const after = trailing ?? (kind === 'accent' ? 'arrow' : undefined);
  const solid = kind === 'solid';
  const ink = solid ? t.onInk : t.ink;
  const frame = solid ? { backgroundColor: t.ink, borderColor: t.ink }
    : kind === 'accent' ? { backgroundColor: 'transparent', borderColor: t.accent }
      : kind === 'ghost' ? { backgroundColor: 'transparent', borderColor: 'transparent' }
        : { backgroundColor: t.fill, borderColor: 'transparent' };
  return <Animated.View style={[{ maxWidth: '100%', transform: [{ scale }] }, block && { alignSelf: 'stretch' }]}><Pressable {...events} accessibilityRole="button"
    accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress}
    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.button, frame,
      (pressed || hovered) && !solid && { backgroundColor: tint(t.sky, t.dark ? 0.2 : 0.16) }, pressed && solid && { opacity: 0.88 },
      disabled && styles.disabled]}>
    {lead && <Icon name={lead} size={18} color={ink} strokeWidth={solid ? 2 : 1.8} />}
    <Text style={[styles.buttonText, { color: ink }]}>{label}</Text>
    {after && <Icon name={after} size={18} color={kind === 'accent' ? t.accent : ink} strokeWidth={1.8} />}
  </Pressable></Animated.View>;
}

// Selectable chip. `round` is a day toggle. Selection always shows a tick. `lead` goes before the label;
// `checkbox` suits chips that toggle independently of each other.
export function Chip({ label, accessibilityLabel = label, selected, onPress, round, lead, role = 'button' }: {
  label: string; accessibilityLabel?: string; selected: boolean; onPress: () => void; round?: boolean; lead?: ReactNode;
  role?: 'button' | 'checkbox';
}) {
  const { scale, ...events } = usePressMotion();
  const pop = usePop(selected);
  const t = usePalette();
  return <Animated.View style={[round && { flex: 1, maxWidth: 56 }, { transform: [{ scale: Animated.multiply(scale, pop) }] }]}>
    <Pressable {...events} accessibilityRole={role} accessibilityLabel={accessibilityLabel}
      accessibilityState={role === 'checkbox' ? { checked: selected } : { selected }} onPress={onPress}
      style={({ pressed }) => [styles.chip, round && styles.round, { backgroundColor: selected ? t.ink : pressed ? tint(t.sky, 0.2) : t.fill }]}>
      {lead}
      {selected && !round && <Icon name="check" size={15} color={t.onInk} strokeWidth={2.2} />}
      <Text style={[styles.chipText, round && styles.roundText, { color: selected ? t.onInk : t.ink }]}>{label}</Text>
      {selected && round && <View aria-hidden style={[styles.roundTick, { backgroundColor: t.accent, borderColor: t.surface }]}>
        <Icon name="check" size={10} color={colors['pure-white']} strokeWidth={3} /></View>}
    </Pressable>
  </Animated.View>;
}

const tones = { done: 'sage', skipped: 'sand', planned: 'sky', personal: 'sand', reviewed: 'sage' } as const;
export function Pill({ label, tone, icon }: { label: string; tone: keyof typeof tones; icon?: IconName }) {
  const t = usePalette();
  return <View style={[styles.pill, { backgroundColor: tint(t[tones[tone]], t.wash + 0.15) }]}>
    {icon && <Icon name={icon} size={13} color={t.ink} strokeWidth={2} />}
    <Text style={[styles.pillText, { color: t.ink }]}>{label}</Text>
  </View>;
}

export function Check({ label, checked, onPress, disabled }: {
  label: string; checked: boolean; onPress: () => void; disabled?: boolean;
}) {
  const t = usePalette();
  const pop = usePop(checked);
  return <Pressable accessibilityRole="checkbox" accessibilityLabel={label} aria-checked={checked} accessibilityState={{ checked, disabled }}
    disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.check, pressed && { backgroundColor: t.fill }, disabled && styles.disabled]}>
    <Animated.View style={[styles.box, { borderColor: checked ? t.ink : t.border, backgroundColor: checked ? t.ink : 'transparent', transform: [{ scale: pop }] }]}>
      {checked && <Icon name="check" size={15} color={t.onInk} strokeWidth={2.6} />}
    </Animated.View>
    <Text style={[styles.copy, styles.checkText, { color: checked ? t.muted : t.body }, checked && { textDecorationLine: 'line-through' }]}>{label}</Text>
  </Pressable>;
}

export function Field({ label, value, onChange, multiline = false, maxLength = 120, icon, placeholder }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean; maxLength?: number; icon?: IconName; placeholder?: string;
}) {
  const t = usePalette();
  const [focused, setFocused] = useState(false);
  return <View style={{ gap: 6, flexGrow: 1 }}>
    <Text style={[styles.fieldLabel, { color: t.muted }]}>{label}</Text>
    <View style={[styles.input, { backgroundColor: focused ? t.surface : t.fill, borderColor: focused ? t.ink : 'transparent' }]}>
      {icon && <View style={styles.inputIcon}><Icon name={icon} size={18} color={focused ? t.ink : t.muted} /></View>}
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={t.muted}
        maxLength={maxLength} multiline={multiline} selectionColor={colors['sky-blue']} keyboardAppearance={t.dark ? 'dark' : 'light'}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={[styles.inputText, { color: t.body }, multiline && styles.multiline, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]} />
    </View>
  </View>;
}
export function Toggle({ label, value, onChange, icon = 'bell', hint }: {
  label: string; value: boolean; onChange: (value: boolean) => void; icon?: IconName; hint?: string;
}) {
  const t = usePalette();
  return <View style={styles.toggle}>
    <IconBadge icon={icon} color={t.sky} size={40} />
    <View style={{ flex: 1, gap: 2 }}><Text style={[styles.rowTitle, { color: t.ink }]}>{label}</Text>{hint && <Copy small muted>{hint}</Copy>}</View>
    <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: t.ink, false: t.line }}
      thumbColor={Platform.OS === 'android' ? t.surface : undefined} ios_backgroundColor={t.line} />
  </View>;
}

export function Meta({ icon, children }: { icon: IconName; children: ReactNode }) {
  const t = usePalette();
  return <View style={[styles.meta, { backgroundColor: t.fill }]}>
    <Icon name={icon} size={16} /><Text style={[styles.small, { color: t.body, flexShrink: 1 }]}>{children}</Text>
  </View>;
}

export function SectionTitle({ label, title, action }: { label: string; title: string; action?: ReactNode }) {
  const t = usePalette();
  return <View style={styles.sectionHead}>
    <View style={{ gap: 2, flexShrink: 1 }}>
      <Text style={[styles.label, { color: t.accentText }]}>{label}</Text>
      <Heading size="md">{title}</Heading>
    </View>
    {action}
  </View>;
}

// Bottom sheet for short tasks over the current screen. The card rises in; the scrim closes it.
export function Sheet({ open, title, close, children }: { open: boolean; title: string; close: () => void; children: ReactNode }) {
  const t = usePalette();
  const motion = useMotionEnabled();
  return <Modal transparent visible={open} animationType={motion ? 'fade' : 'none'} onRequestClose={close} statusBarTranslucent>
    <Entrance.Provider value><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.sheetOverlay}>
      <Pressable accessible={false} tabIndex={-1} style={[StyleSheet.absoluteFill, { backgroundColor: t.scrim }]} onPress={close} />
      <Reveal distance={32} style={[styles.sheet, { backgroundColor: t.canvas, boxShadow: t.lift }]}>
        <SafeAreaView edges={['bottom', 'left', 'right']} accessibilityViewIsModal onAccessibilityEscape={close} style={{ flexShrink: 1 }}>
          <View aria-hidden style={[styles.sheetHandle, { backgroundColor: t.border }]} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetContent}>
            <View style={styles.sheetHead}>
              <View style={{ flex: 1 }}><Heading size="md">{title}</Heading></View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close}
                style={({ pressed }) => [styles.sheetClose, { backgroundColor: pressed ? tint(t.sky, 0.25) : t.fill }]}>
                <Icon name="close" size={18} strokeWidth={2} />
              </Pressable>
            </View>
            {children}
          </ScrollView>
        </SafeAreaView>
      </Reveal>
    </KeyboardAvoidingView></Entrance.Provider>
  </Modal>;
}

const styles = StyleSheet.create({
  sheetOverlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '92%', width: '100%', maxWidth: 720, alignSelf: 'center', borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden' },
  sheetHandle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginTop: 10, opacity: 0.5 },
  sheetContent: { padding: 20, paddingBottom: 28, gap: 16 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sheetClose: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20, paddingTop: space.md, paddingBottom: space.xxxl, gap: space.xl },
  wide: { maxWidth: 1100 }, section: { gap: space.xl, marginBottom: space.xl },
  header: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2 },
  bleed: { paddingBottom: 0 },
  sectionInner: { width: '100%', maxWidth: 1100, alignSelf: 'center', paddingHorizontal: 20, gap: space.lg },
  heading: { fontWeight: '700' },
  copy: { fontSize: 16, lineHeight: 24 }, small: { fontSize: 14, lineHeight: 20 },
  label: { fontSize: 12, lineHeight: 16, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: '600' },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  sectionHead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 },
  notice: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', padding: space.lg, borderRadius: radius.lg },
  noticeText: { flex: 1 },
  card: { gap: space.lg, padding: 20, borderRadius: radius.card, borderWidth: 1 },
  flush: { padding: 0, gap: 0, overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 74 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, minHeight: 72 },
  rowTitle: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  button: { minHeight: 48, flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20,
    paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1.5 },
  disabled: { opacity: 0.4 },
  buttonText: { fontSize: 15, lineHeight: 20, fontWeight: '600', flexShrink: 1 },
  chip: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, borderRadius: radius.pill },
  chipText: { fontSize: 14, fontWeight: '600' },
  round: { height: 46, paddingHorizontal: 0, justifyContent: 'center' },
  roundText: { fontSize: 12 },
  roundTick: { position: 'absolute', top: -3, right: -3, width: 18, height: 18, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  pillText: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
  check: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 10 },
  checkText: { flex: 1 },
  box: { width: 26, height: 26, borderWidth: 1.5, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  fieldLabel: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  input: { flexDirection: 'row', alignItems: 'flex-start', borderWidth: 1.5, borderRadius: radius.lg, minHeight: 52 },
  inputIcon: { paddingLeft: 14, paddingTop: 15 },
  inputText: { flex: 1, minHeight: 49, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16 },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, alignSelf: 'flex-start', maxWidth: '100%' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
