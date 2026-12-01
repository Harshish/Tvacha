import { pad } from './calendar';
import type { Recipe, Step, Timer } from './types';

// "m:ss" or plain seconds, up to 99:59.
export function parseClock(text: string) {
  const match = /^(?:(\d{1,2}):)?(\d{1,2})$/.exec(text.trim());
  if (!match) return undefined;
  const [minutes, seconds] = [Number(match[1] ?? 0), Number(match[2])];
  return match[1] !== undefined && seconds > 59 ? undefined : minutes * 60 + seconds;
}

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${pad(Math.floor(seconds % 60))}`;

export type TimerPhase = 'on' | 'rest' | 'done';
export type TimerState = { rep: number; phase: TimerPhase; left: number };

// Where a timer is after `elapsed` seconds: on, rest between reps, or done. `left` counts down the current phase.
export function timerAt({ on, rest, reps }: Timer, elapsed: number): TimerState {
  let start = 0;
  for (let rep = 1; rep <= reps; rep++) {
    if (elapsed < start + on) return { rep, phase: 'on', left: start + on - elapsed };
    start += on;
    if (rep === reps) break;
    if (elapsed < start + rest) return { rep, phase: 'rest', left: start + rest - elapsed };
    start += rest;
  }
  return { rep: reps, phase: 'done', left: 0 };
}

export const timerLabel = ({ on, rest, reps }: Timer) =>
  reps === 1 ? clock(on) : `${reps} × ${clock(on)}${rest ? ` on, ${clock(rest)} rest` : ''}`;

// A step without a timer of its own runs for its recipe's leave-on time, so editing the recipe updates every step using it.
export const stepTimer = (step: Step, recipe?: Recipe): Timer | undefined =>
  step.timer ?? (recipe?.leaveOn ? { on: recipe.leaveOn, rest: 0, reps: 1 } : undefined);
