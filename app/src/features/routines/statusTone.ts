import type { OccurrenceStatus } from '@/domain/types';
import type { IconName, PillTone } from '@/ui';

// How a recorded status is tagged wherever it appears.
export const statusTone: Record<OccurrenceStatus, readonly [PillTone, IconName]> = {
  Completed: ['done', 'check'],
  Skipped: ['skipped', 'skip'],
};
