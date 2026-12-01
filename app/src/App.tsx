import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/brand/Logo';
import { HomeScreen } from '@/home/HomeScreen';
import { NavigationContext, tabs, type Navigator, type Route } from '@/navigation';
import { RecipeScreen } from '@/recipes/RecipeScreen';
import { RecipesScreen } from '@/recipes/RecipesScreen';
import { RoutineScreen } from '@/routines/RoutineScreen';
import { RoutinesScreen } from '@/routines/RoutinesScreen';
import { contentWidth, dark, fonts, FontsLoaded, light, Palette, space, usePalette } from '@/theme';

function renderScreen(route: Route) {
  switch (route.screen) {
    case 'home':
      return <HomeScreen />;
    case 'routines':
      return <RoutinesScreen />;
    case 'routine':
      return <RoutineScreen id={route.id} />;
    case 'recipes':
      return <RecipesScreen />;
    case 'recipe':
      return <RecipeScreen recipe={route.recipe} />;
  }
}

export default function App() {
  const [fontsLoaded] = useFonts(fonts);
  const theme = useColorScheme() === 'dark' ? dark : light;
  return (
    <SafeAreaProvider>
      <FontsLoaded.Provider value={fontsLoaded}>
        <Palette.Provider value={theme}>
          <Shell />
        </Palette.Provider>
      </FontsLoaded.Provider>
    </SafeAreaProvider>
  );
}

// A stack of routes per tab; only the top one is on screen.
function Shell() {
  const t = usePalette();
  const insets = useSafeAreaInsets();
  const [stack, setStack] = useState<Route[]>([{ screen: 'home' }]);
  const route = stack[stack.length - 1];
  const tab = stack[0].screen;
  const navigator: Navigator = {
    go: next => setStack(current => [...current, next]),
    back: () => setStack(current => (current.length > 1 ? current.slice(0, -1) : current)),
    openTab: next => setStack([{ screen: next }]),
  };

  const canGoBack = stack.length > 1;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canGoBack) return false;
      setStack(current => current.slice(0, -1));
      return true;
    });
    return () => sub.remove();
  }, [canGoBack]);

  return (
    <NavigationContext.Provider value={navigator}>
      <View style={[s.fill, { backgroundColor: t.canvas, paddingTop: insets.top }]}>
        <View style={s.header}>
          {canGoBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={navigator.back}
            >
              <Text style={[s.back, { color: t.ink }]}>‹ Back</Text>
            </Pressable>
          ) : (
            <Logo height={28} />
          )}
        </View>
        <ScrollView
          key={stack.length + route.screen}
          style={s.fill}
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
        >
          {renderScreen(route)}
        </ScrollView>
        <View
          accessibilityRole="tablist"
          style={[s.tabs, { borderColor: t.line, paddingBottom: insets.bottom }]}
        >
          {tabs.map(([name, label]) => (
            <Pressable
              key={name}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: tab === name }}
              onPress={() => navigator.openTab(name)}
              style={s.tab}
            >
              <Text style={[s.tabLabel, { color: tab === name ? t.accent : t.muted }]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </NavigationContext.Provider>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  header: { minHeight: 56, justifyContent: 'center', paddingHorizontal: space.xl },
  back: { fontSize: 17, fontWeight: '600' },
  content: {
    gap: space.lg,
    padding: space.xl,
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
  },
  tabs: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: 'center', paddingVertical: space.md },
  tabLabel: { fontSize: 14, fontWeight: '600' },
});
