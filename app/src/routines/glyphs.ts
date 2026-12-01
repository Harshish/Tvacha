import type { GlyphName } from '@/ui';

import { reminds } from './schedule';
import type { Routine } from './store';

// Picks an illustration from what a step or routine is called, or when it happens.

// First match wins, so the more specific words come first.
const stepWords: [RegExp, GlyphName][] = [
  [/lip/, 'lipstick'],
  [/sun ?screen|spf|sun/, 'sun'],
  [/mist|spray|rose ?water/, 'mist'],
  [/rose|flower|petal/, 'rose'],
  [/oil/, 'drop'],
  [/serum|toner|essence|dropper|drops?\b/, 'dropper'],
  [/steam|towel|warm/, 'steam'],
  [/exfol|scrub|polish|ubtan/, 'scrub'],
  [/pack|mask|lep|clay|mud/, 'mask'],
  [/massage|gua ?sha|roller|knead/, 'hands'],
  [/moistur|cream|lotion|balm|butter|ghee|gel|aloe/, 'jar'],
  [/clean|wash|foam|soap|rinse/, 'bubbles'],
];

export function stepGlyph(name: string): GlyphName {
  const text = name.toLowerCase();
  return stepWords.find(([words]) => words.test(text))?.[1] ?? 'leaf';
}

// Morning, daytime or evening, from the reminder time, or failing that the name.
export function routineGlyph(routine: Pick<Routine, 'name' | 'schedule'>): GlyphName {
  const { schedule } = routine;
  if (reminds(schedule))
    return schedule.hour < 11 ? 'sunrise' : schedule.hour < 17 ? 'sun' : 'moon';
  const text = routine.name.toLowerCase();
  if (/morning|wake|dawn|am\b/.test(text)) return 'sunrise';
  if (/evening|night|bed|pm\b/.test(text)) return 'moon';
  if (/mask|pack|weekend|sunday/.test(text)) return 'mask';
  return 'lotus';
}
