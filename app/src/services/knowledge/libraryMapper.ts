import {
  isSkinGoal,
  type EvidenceGrade,
  type LibraryRecipe,
  type SkinFeel,
  type TimeOfDay,
  type Unit,
} from '@/domain/library';

// What GET /library answers: knowledge/src/export.ts. Kept apart from the domain model so a server change only
// touches this mapper.
export type ExportedLibrary = {
  ingredients: Record<string, { name: string; color: string; speck: boolean }>;
  recipes: {
    id: string;
    status: 'draft' | 'checked' | 'published';
    version: number;
    name: string;
    summary: string | null;
    goals: string[];
    grade: string;
    feels: string[];
    leaveOnMinutes: number;
    perWeek: number;
    timeOfDay: string;
    ingredients: { id: string; amount: number; unit: string }[];
    method: string[];
    exclusions: string[];
    // Absent from servers older than the cautions migration.
    cautions?: string[];
  }[];
};

// Published recipes for a goal the app knows; with `includeDrafts`, complete drafts too, marked as such.
export const toLibraryRecipes = (
  exported: ExportedLibrary,
  { includeDrafts }: { includeDrafts: boolean },
): LibraryRecipe[] =>
  exported.recipes
    .filter(
      recipe => (recipe.status === 'published' || includeDrafts) && recipe.goals.some(isSkinGoal),
    )
    .map(({ id, status, version: _version, summary, goals: ids, ...recipe }) => {
      const goalIds = ids.filter(isSkinGoal);
      return {
        ...recipe,
        id: `library:${id}`,
        summary: summary ?? '',
        goal: goalIds[0],
        goals: goalIds,
        draft: status !== 'published',
        feels: recipe.feels as SkinFeel[],
        grade: recipe.grade as EvidenceGrade,
        timeOfDay: recipe.timeOfDay as TimeOfDay,
        cautions: recipe.cautions ?? [],
        ingredients: recipe.ingredients.map(item => ({
          ...exported.ingredients[item.id],
          ...item,
          unit: item.unit as Unit,
        })),
      };
    });
