import { isRunningInExpoGo } from 'expo';
import { useFonts } from 'expo-font';
import * as NativeSplash from 'expo-splash-screen';
import { startTransition, useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BrandSplash } from '@/brand/BrandSplash';
import { HomeScreen } from '@/home/HomeScreen';
import { Entrance, MotionProvider } from '@/motion';
import { Masthead } from '@/navigation/components/Masthead';
import { TabBar } from '@/navigation/components/TabBar';
import { NavigationContext, type Navigator, type Route, type Tab } from '@/navigation/routes';
import { useWideNavigation } from '@/navigation/useWideNavigation';
import { RecipeScreen } from '@/recipes/RecipeScreen';
import { RecipesScreen } from '@/recipes/RecipesScreen';
import { useOpenFromNotification, setUpNotifications } from '@/routines/reminders';
import { RoutineScreen } from '@/routines/RoutineScreen';
import { RoutinesScreen } from '@/routines/RoutinesScreen';
import { RunScreen } from '@/routines/RunScreen';
import { BrandFontsLoaded, brandFonts, space, ThemeProvider } from '@/theme';
import { Page } from '@/ui';

// Keep the native splash (the theme's paper) up until BrandSplash has drawn its first frame over it.
void NativeSplash.preventAutoHideAsync().catch(() => {});
if (!isRunningInExpoGo()) NativeSplash.setOptions({ fade: true, duration: 200 });
setUpNotifications();

function renderScreen(route: Route) {
  switch (route.screen) {
    case 'today':
      return <HomeScreen />;
    case 'routines':
      return <RoutinesScreen />;
    case 'routine':
      return <RoutineScreen id={route.id} />;
    case 'run':
      return <RunScreen id={route.id} />;
    case 'recipes':
      return <RecipesScreen />;
    case 'recipe':
      return <RecipeScreen recipe={route.recipe} />;
  }
}

export default function App() {
  const [loaded, fontError] = useFonts(brandFonts);
  const [splash, setSplash] = useState(true);
  return (
    <SafeAreaProvider>
      <BrandFontsLoaded.Provider value={loaded}>
        <ThemeProvider>
          <MotionProvider>
            <View style={{ flex: 1 }}>
              <Shell />
              {splash && (
                <BrandSplash ready={loaded || !!fontError} onDone={() => setSplash(false)} />
              )}
            </View>
          </MotionProvider>
        </ThemeProvider>
      </BrandFontsLoaded.Provider>
    </SafeAreaProvider>
  );
}

// A stack of routes under the current tab; only the top one is on screen. Pushed screens play their entrance.
function Shell() {
  const [stack, setStack] = useState<Route[]>([{ screen: 'today' }]);
  const [entrance, setEntrance] = useState(true);
  const wideNav = useWideNavigation();
  const route = stack[stack.length - 1];
  const tab = stack[0].screen as Tab;
  const navigate = (update: (current: Route[]) => Route[], rise: boolean) =>
    startTransition(() => {
      setEntrance(rise);
      setStack(update);
    });
  const navigator: Navigator = {
    go: next => navigate(current => [...current, next], true),
    back: () => navigate(current => (current.length > 1 ? current.slice(0, -1) : current), false),
    root: () => navigate(current => current.slice(0, 1), false),
    openTab: next => navigate(() => [{ screen: next }], false),
  };

  // A tapped reminder or step alert opens its routine, running, over Today.
  useOpenFromNotification(id => navigate(() => [{ screen: 'today' }, { screen: 'run', id }], true));

  const canGoBack = stack.length > 1;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canGoBack) return false;
      setStack(current => current.slice(0, -1));
      return true;
    });
    return () => sub.remove();
  }, [canGoBack]);

  // Today stacks its own full-width colour sections.
  const bleed = route.screen === 'today';
  const screen = renderScreen(route);
  return (
    <NavigationContext.Provider value={navigator}>
      <Entrance.Provider value={entrance}>
        <Page
          bleed={bleed}
          contentKey={`${route.screen}:${stack.length}`}
          header={
            <Masthead
              active={tab}
              open={navigator.openTab}
              back={canGoBack ? navigator.back : undefined}
            />
          }
          footer={!wideNav && <TabBar active={tab} open={navigator.openTab} />}
        >
          {bleed ? screen : <View style={{ gap: space.xl }}>{screen}</View>}
        </Page>
      </Entrance.Provider>
    </NavigationContext.Provider>
  );
}
