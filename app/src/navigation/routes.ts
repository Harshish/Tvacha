import { findRoutine } from '@/domain/plan';
import type { Plan } from '@/domain/types';
import type { Accent } from '@/theme';

// Top-level sections, in tab order: [tab, label, accent colour, description].
export const destinations = [
  ['today', 'Today', 'gold', 'Agenda and progress'],
  ['routines', 'Routines', 'accent', 'Steps, days and times'],
  ['recipes', 'Recipes', 'sage', 'Personal preparations'],
  ['shopping', 'Shopping', 'sky', 'Ingredients to pick up'],
  ['history', 'History', 'sand', 'Completed and skipped'],
] as const satisfies readonly (readonly [string, string, Accent, string])[];

export type Tab = (typeof destinations)[number][0];

// Every screen and the parameters it needs, like a navigator's param list.
type NoParams = object;
type RouteParams = { [T in Tab]: NoParams } & {
  routine: { id: number };
  'routine-edit': { id: number };
  recipe: { id: string };
  'recipe-edit': { id: string };
  ingredients: { id: string };
  library: { id: string };
  'library-copy': { id: string };
  occurrence: { id: number; date: string };
  guidance: NoParams;
  'reviewed-copy': { id: number; stepId: string };
};

export type ScreenName = keyof RouteParams;
export type RouteOf<S extends ScreenName> = { screen: S } & RouteParams[S];
// A stack of these is the navigation state.
export type Route = { [S in ScreenName]: RouteOf<S> }[ScreenName];

export const home = { screen: 'today' } as const satisfies Route;

// Changes whenever the visible screen does, so the page resets its scroll.
export const routeKey = (route: Route, depth: number) =>
  `${route.screen}:${'id' in route ? route.id : ''}:${depth}`;

// Editors keep focus: no tab bar while a form may hold unsaved changes.
export const isEditor = (route: Route, plan: Plan) =>
  route.screen === 'recipe-edit' ||
  route.screen === 'library-copy' ||
  (route.screen === 'routine-edit' && !findRoutine(plan, route.id));
