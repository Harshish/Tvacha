// Core planner model. Pure data: no React, React Native or Expo imports anywhere in `domain/`.

export type Ingredient = { name: string; amount: string };

// `leaveOn` (seconds) is how long the preparation stays on; see `stepTimer`.
export type Recipe = {
  id: string;
  name: string;
  ingredients: Ingredient[];
  instructions: string;
  leaveOn?: number;
};

export type ReviewedRecipe = Recipe & {
  review: { traditionalUse: string; humanEvidence: string; stopInstructions: string };
};

export type AnyRecipe = Recipe | ReviewedRecipe;

// Seconds. The last rep has no rest.
export type Timer = { on: number; rest: number; reps: number };

// A library step, shared by every routine that lists its id.
export type Step = { id: string; name: string; note: string; recipeId?: string; timer?: Timer };

// `steps` is the ordered chain of library step ids; an id may repeat.
export type Routine = {
  id: number;
  name: string;
  steps: string[];
  days: number[];
  time: string;
  reminder: boolean;
};

export type OccurrenceStatus = 'Completed' | 'Skipped';

// A step as it was followed: the library step with its recipe resolved and copied in.
export type ResolvedStep = Step & { recipe?: AnyRecipe };

export type Occurrence = {
  routineId: number;
  date: string;
  time: string;
  name: string;
  status: OccurrenceStatus;
  steps: ResolvedStep[];
};

export type ShoppingItem = { id: number; label: string; checked: boolean };

export type Plan = {
  routines: Routine[];
  steps: Step[];
  recipes: Recipe[];
  history: Occurrence[];
  shopping: ShoppingItem[];
  shoppingReminder?: number;
};

export type ReviewedStarter = {
  approved: true;
  sourceVerification: string;
  safetySignOff: string;
  name: string;
  exclusions: string[];
  steps: (Pick<Step, 'name'> & { recipe?: ReviewedRecipe })[];
};
