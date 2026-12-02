import { useEffect, useState, type ReactNode } from 'react';
import {
  Animated,
  Platform,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
  type FlatListProps,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import { driver } from '@/motion';
import { layout, space, usePalette } from '@/theme';

import { HeroDecor } from '../decor/HeroDecor';
import { shared } from '../styles';
import { HeaderInset, PageScroll, ScrollY } from './PageContext';
import { useThemedScrollbars } from './useThemedScrollbars';

export type PageList<T> = Pick<FlatListProps<T>, 'data' | 'renderItem' | 'keyExtractor'>;

// A screen's scroll container.
// `bleed` drops the page padding so screens can stack full-width colour sections.
// `footer` (the phone tab bar) sits below the scroll area and paints its own bottom inset; `overlay` floats above the content.
// `header` floats over the top of the content, which starts below it and scrolls beneath it; the header paints the top inset.
// `list` renders a virtualised list with `children` as its header. `contentKey` resets scrolling when it changes.
export function Page<T>({
  children,
  wide,
  bleed,
  header,
  overlay,
  footer,
  list,
  contentKey,
}: {
  children: ReactNode;
  wide?: boolean;
  bleed?: boolean;
  header?: ReactNode;
  overlay?: ReactNode;
  footer?: ReactNode;
  contentKey?: string;
  list?: PageList<T>;
}) {
  const t = usePalette();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [y] = useState(() => new Animated.Value(0));
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [top, setTop] = useState(
    header
      ? insets.top +
          (width >= layout.wideNavigation ? layout.barHeight.wide : layout.barHeight.phone)
      : 0,
  );
  useEffect(() => {
    y.setValue(0);
  }, [contentKey, y]);
  useThemedScrollbars(t);
  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y } } }], {
    useNativeDriver: driver,
  });
  const content = [
    bleed ? s.bleed : [s.content, wide && s.wide],
    { paddingTop: top + (bleed ? 0 : space.md) },
  ];
  const List = Animated.FlatList as unknown as (
    props: FlatListProps<T> & { onScroll: unknown },
  ) => ReactNode;
  const edges: Edge[] = [
    'left',
    'right',
    ...(header ? [] : (['top'] as const)),
    ...(footer ? [] : (['bottom'] as const)),
  ];
  const indicatorStyle = t.dark ? 'white' : 'black';
  return (
    <ScrollY.Provider value={y}>
      <HeaderInset.Provider value={top}>
        <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: t.canvas }}>
          <StatusBar barStyle={t.dark ? 'light-content' : 'dark-content'} />
          <View style={{ flex: 1, overflow: 'hidden' }}>
            <HeroDecor wide={width >= layout.wideNavigation} />
            {list ? (
              <List
                key={contentKey}
                {...list}
                onScroll={onScroll}
                scrollEventThrottle={16}
                contentContainerStyle={[content, { gap: 0 }]}
                scrollIndicatorInsets={{ top }}
                indicatorStyle={indicatorStyle}
                initialNumToRender={10}
                maxToRenderPerBatch={8}
                windowSize={7}
                removeClippedSubviews={Platform.OS === 'android'}
                ItemSeparatorComponent={RowSeparator}
                ListHeaderComponent={<View style={s.section}>{children}</View>}
              />
            ) : (
              <Animated.ScrollView
                key={contentKey}
                scrollEnabled={scrollEnabled}
                onScroll={onScroll}
                scrollEventThrottle={16}
                contentContainerStyle={content}
                scrollIndicatorInsets={{ top }}
                indicatorStyle={indicatorStyle}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
              >
                <PageScroll.Provider value={setScrollEnabled}>{children}</PageScroll.Provider>
              </Animated.ScrollView>
            )}
            {header && (
              <View
                style={s.header}
                pointerEvents="box-none"
                onLayout={e => setTop(e.nativeEvent.layout.height)}
              >
                {header}
              </View>
            )}
            {overlay}
          </View>
          {footer}
        </SafeAreaView>
      </HeaderInset.Provider>
    </ScrollY.Provider>
  );
}

function RowSeparator() {
  const t = usePalette();
  return (
    <View style={{ backgroundColor: t.surface }}>
      <View style={[shared.separator, { backgroundColor: t.line }]} />
    </View>
  );
}

const s = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: layout.content,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: space.md,
    paddingBottom: space.xxxl,
    gap: space.xl,
  },
  wide: { maxWidth: layout.wide },
  section: { gap: space.xl, marginBottom: space.xl },
  header: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2 },
  bleed: { paddingBottom: 0 },
});
