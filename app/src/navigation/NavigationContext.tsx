import { createContext, startTransition, useContext, useState } from 'react';

import { home, type Route, type Tab } from './routes';

export type Navigator = {
  // Pushes a screen; it plays its entrance.
  go: (next: Route) => void;
  // Swaps the top screen, such as an editor for what it saved.
  replace: (next: Route) => void;
  back: () => void;
  // Back to the current tab's root.
  popToRoot: () => void;
  // Jumps to a tab's root, shown at rest.
  openTab: (tab: Tab) => void;
  // Sets the whole stack at once, such as when a reminder opens the app.
  reset: (stack: Route[]) => void;
};

// A stack navigator. Navigation renders the next screen as a transition, so press feedback, the tab pill and haptics
// land first. Only pushed screens play their entrance; tab switches and Back show the screen at rest.
export function useNavigationStack({ onTabChange }: { onTabChange: () => void }) {
  const [stack, setStack] = useState<Route[]>([home]);
  const [entrance, setEntrance] = useState(true);
  const route = stack[stack.length - 1];
  const navigate = (update: (current: Route[]) => Route[], rise: boolean) =>
    startTransition(() => {
      setEntrance(rise);
      setStack(update);
    });
  const navigator: Navigator = {
    go: next => navigate(current => [...current, next], true),
    replace: next => setStack(current => [...current.slice(0, -1), next]),
    back: () => navigate(current => (current.length > 1 ? current.slice(0, -1) : current), false),
    popToRoot: () => navigate(current => [current[0]], false),
    openTab: tab => {
      if (route.screen !== tab) onTabChange();
      navigate(() => [{ screen: tab }], false);
    },
    reset: setStack,
  };
  return { stack, route, root: stack[0].screen as Tab, entrance, navigator };
}

export const NavigationContext = createContext<Navigator | null>(null);

export function useNavigator() {
  const value = useContext(NavigationContext);
  if (!value) throw new Error('useNavigator must be used inside NavigationContext');
  return value;
}
