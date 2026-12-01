import { useEffect } from 'react';
import { View } from 'react-native';

import { LogoLoader } from '@/brand/LiveLogo';
import { useHistoryList } from '@/features/history/useHistoryList';
import { Entrance } from '@/motion';
import { Masthead } from '@/navigation/components/Masthead';
import { TabBar } from '@/navigation/components/TabBar';
import {
  NavigationContext,
  useNavigationStack,
  type Navigator,
} from '@/navigation/NavigationContext';
import { home, isEditor, routeKey, type Route, type Tab } from '@/navigation/routes';
import { useAndroidBack } from '@/navigation/useAndroidBack';
import { useWideNavigation } from '@/navigation/useWideNavigation';
import { useServices } from '@/services/ServicesProvider';
import { useJournalSounds } from '@/sound/JournalSounds';
import { CatalogProvider } from '@/state/CatalogContext';
import { ClockContext, useClock } from '@/state/clock';
import { PlanContext, usePlan } from '@/state/PlanContext';
import { useLibrary } from '@/state/useLibrary';
import { usePlanStore } from '@/state/usePlanStore';
import { useToast } from '@/state/useToast';
import { space } from '@/theme';
import { Copy, Heading, Notice, Page, Section, Toast, type ToastMessage } from '@/ui';

import { isBleed, renderScreen } from './screens';

// The planner: owns the plan, the clock and navigation, and provides them to the screens. Until the plan has opened
// it shows a loader (or why it could not open); `onReady` fires once either is on screen.
export function Planner({ onReady }: { onReady: () => void }) {
  const { reminders } = useServices();
  const { play } = useJournalSounds();
  const toast = useToast();
  const store = usePlanStore({ onSaved: () => play('pencil'), onToast: toast.show });
  const clock = useClock(store.plan?.shoppingReminder);
  const library = useLibrary();
  const nav = useNavigationStack({ onTabChange: () => play('page') });
  useAndroidBack(nav.stack, nav.navigator, store.isWriting);

  // A tapped reminder opens its routine (above Today) or the shopping list, even from a closed app.
  const { reset } = nav.navigator;
  useEffect(
    () =>
      reminders.watchTaps({
        openRoutine: id => reset([home, { screen: 'routine', id }]),
        openShopping: () => reset([{ screen: 'shopping' }]),
      }),
    [reminders, reset],
  );

  const opened = !!store.plan || !!store.error;
  useEffect(() => {
    if (opened) onReady();
    // Fire once, when the plan first opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);

  if (!store.plan) return <Opening error={store.error} />;
  return (
    <PlanContext.Provider value={{ plan: store.plan, saving: store.saving, commit: store.commit }}>
      <ClockContext.Provider value={clock}>
        <CatalogProvider library={library}>
          <NavigationContext.Provider value={nav.navigator}>
            <Entrance.Provider value={nav.entrance}>
              <PlannerLayout
                route={nav.route}
                root={nav.root}
                depth={nav.stack.length}
                navigator={nav.navigator}
                saveError={store.error}
                reminderWarning={store.reminderWarning}
                toast={toast.toast}
              />
            </Entrance.Provider>
          </NavigationContext.Provider>
        </CatalogProvider>
      </ClockContext.Provider>
    </PlanContext.Provider>
  );
}

function Opening({ error }: { error: string }) {
  return (
    <Page>
      <Heading>Tvacha</Heading>
      {error ? (
        <Notice>{error}</Notice>
      ) : (
        <View style={{ alignItems: 'center', gap: 16, paddingVertical: 48 }}>
          <LogoLoader size={89} label="Opening your plan" />
          <Copy muted>Opening your plan…</Copy>
        </View>
      )}
    </Page>
  );
}

// The chrome around the current screen: masthead, tab bar on phones, save notices and the toast.
function PlannerLayout({
  route,
  root,
  depth,
  navigator,
  saveError,
  reminderWarning,
  toast,
}: {
  route: Route;
  root: Tab;
  depth: number;
  navigator: Navigator;
  saveError: string;
  reminderWarning: string;
  toast?: ToastMessage;
}) {
  const { plan, saving } = usePlan();
  const wideNav = useWideNavigation();
  const list = useHistoryList(route.screen === 'history');
  const screen = renderScreen(route);
  const bleed = isBleed(route);
  const notices = (saveError || reminderWarning) && (
    <>
      {!!saveError && <Notice>{saveError}</Notice>}
      {!!reminderWarning && <Notice>{reminderWarning}</Notice>}
    </>
  );
  return (
    <Page
      bleed={bleed}
      contentKey={routeKey(route, depth)}
      header={
        <Masthead
          active={root}
          open={navigator.openTab}
          back={depth > 1 ? navigator.back : undefined}
          saving={saving}
        />
      }
      footer={
        !wideNav &&
        !isEditor(route, plan) && (
          <TabBar active={root} open={navigator.openTab} disabled={saving} />
        )
      }
      overlay={<Toast message={toast} />}
      list={list}
    >
      {bleed ? (
        <>
          {notices && <Section style={{ paddingTop: 8 }}>{notices}</Section>}
          {screen}
        </>
      ) : (
        <View style={{ gap: space.xl }}>
          {notices}
          {screen}
        </View>
      )}
    </Page>
  );
}
