// A running step's countdown: ticking towards `endsAt`, or paused with `left` milliseconds to go.
export type Clock = { endsAt: number } | { left: number };

export const startClock = (minutes: number, now: number): Clock => ({
  endsAt: now + minutes * 60_000,
});

export const paused = (clock: Clock): clock is { left: number } => 'left' in clock;

export const timeLeft = (clock: Clock, now: number) =>
  paused(clock) ? clock.left : Math.max(0, clock.endsAt - now);

export const pause = (clock: Clock, now: number): Clock => ({ left: timeLeft(clock, now) });

export const resume = (clock: Clock, now: number): Clock =>
  paused(clock) ? { endsAt: now + clock.left } : clock;

// More time, also after the clock has run out.
export const addTime = (clock: Clock, ms: number, now: number): Clock =>
  paused(clock) ? { left: clock.left + ms } : { endsAt: Math.max(clock.endsAt, now) + ms };

// 4:05, counting whole seconds up so it reads 0:00 only once the time is up.
export function formatClock(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function spokenClock(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  const parts = [m && `${m} minute${m === 1 ? '' : 's'}`, s && `${s} second${s === 1 ? '' : 's'}`];
  return parts.filter(Boolean).join(' ') || 'No time';
}
