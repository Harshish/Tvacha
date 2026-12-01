import { createContext, useContext } from 'react';

import type { Plan } from '@/domain/types';

import type { Commit } from './usePlanStore';

export type PlanState = { plan: Plan; saving: boolean; commit: Commit };

// The loaded plan. Only provided once it has opened, so consumers never see it undefined.
export const PlanContext = createContext<PlanState | null>(null);

export function usePlan() {
  const value = useContext(PlanContext);
  if (!value) throw new Error('usePlan must be used inside a loaded planner');
  return value;
}
