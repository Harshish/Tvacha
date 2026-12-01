import { createContext, useContext, type ReactNode } from 'react';

import type {
  PlanRepository,
  PreferenceStore,
  RecipeCatalog,
  ReminderScheduler,
} from '@/domain/ports';

import { knowledgeCatalog } from './knowledge/knowledgeClient';
import { reminderScheduler } from './reminders/reminders';
import { planRepository } from './storage/planRepository';
import { preferences } from './storage/preferences';

export type Services = {
  plans: PlanRepository;
  reminders: ReminderScheduler;
  catalog: RecipeCatalog;
  preferences: PreferenceStore;
};

export const defaultServices: Services = {
  plans: planRepository,
  reminders: reminderScheduler,
  catalog: knowledgeCatalog,
  preferences,
};

const ServicesContext = createContext<Services>(defaultServices);

// The app's I/O boundaries. Production uses the defaults; a test or preview can pass its own.
export function ServicesProvider({
  services = defaultServices,
  children,
}: {
  services?: Services;
  children: ReactNode;
}) {
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

export const useServices = () => useContext(ServicesContext);
