import { createElement, type ComponentType } from 'react';

import { GuidanceScreen } from '@/features/guidance/GuidanceScreen';
import { HistoryScreen } from '@/features/history/HistoryScreen';
import { OccurrenceScreen } from '@/features/history/OccurrenceScreen';
import { LibraryCopyScreen } from '@/features/recipes/LibraryCopyScreen';
import { LibraryRecipeScreen } from '@/features/recipes/LibraryRecipeScreen';
import { RecipeEditScreen } from '@/features/recipes/RecipeEditScreen';
import { RecipeScreen } from '@/features/recipes/RecipeScreen';
import { RecipesScreen } from '@/features/recipes/RecipesScreen';
import { ReviewedCopyScreen } from '@/features/recipes/ReviewedCopyScreen';
import { RoutineEditScreen } from '@/features/routines/RoutineEditScreen';
import { RoutineScreen } from '@/features/routines/RoutineScreen';
import { RoutinesScreen } from '@/features/routines/RoutinesScreen';
import { IngredientsScreen } from '@/features/shopping/IngredientsScreen';
import { ShoppingScreen } from '@/features/shopping/ShoppingScreen';
import { TodayScreen } from '@/features/today/TodayScreen';
import type { Route, RouteOf, ScreenName } from '@/navigation/routes';

// Route → screen. Adding a screen means adding its route type and one entry here; the shell never changes.
// The mapped type keeps each screen's `route` prop in step with its route.
const screens: { [S in ScreenName]: ComponentType<{ route: RouteOf<S> }> } = {
  today: TodayScreen,
  routines: RoutinesScreen,
  'routine-edit': RoutineEditScreen,
  routine: RoutineScreen,
  recipes: RecipesScreen,
  recipe: RecipeScreen,
  'recipe-edit': RecipeEditScreen,
  library: LibraryRecipeScreen,
  'library-copy': LibraryCopyScreen,
  'reviewed-copy': ReviewedCopyScreen,
  ingredients: IngredientsScreen,
  shopping: ShoppingScreen,
  history: HistoryScreen,
  occurrence: OccurrenceScreen,
  guidance: GuidanceScreen,
};

// The screen for a route, given its parameters.
export const renderScreen = (route: Route) =>
  createElement(screens[route.screen] as ComponentType<{ route: Route }>, { route });

// Full-bleed screens stack their own colour sections edge to edge.
export const isBleed = (route: Route) => route.screen === 'today';
