import type { SkinGoal, TimeOfDay } from '@/domain/library';
import type { Theme } from '@/theme';
import type { IconName } from '@/ui';

// How each skin goal is drawn: its theme colour and icon.
const goalStyles: Record<SkinGoal, { color: 'sky' | 'gold'; icon: IconName }> = {
  'dry-feel': { color: 'sky', icon: 'drop' },
  'even-tone-after-sun': { color: 'gold', icon: 'sun' },
};

export const goalColor = (t: Theme, goal: SkinGoal) => t[goalStyles[goal].color];
export const goalIcon = (goal: SkinGoal) => goalStyles[goal].icon;
export const timeIcon = (time: TimeOfDay): IconName =>
  time === 'am' ? 'sun' : time === 'pm' ? 'moon' : 'today';
