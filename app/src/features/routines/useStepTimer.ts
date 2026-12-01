import { useEffect, useRef, useState } from 'react';

import { timerAt } from '@/domain/timer';
import type { Timer } from '@/domain/types';
import { haptics } from '@/services/haptics';

const tickMs = 250;

// A step timer on the wall clock, so it stays right after the app is backgrounded. Elapsed time is `banked` while
// paused; while running, it also counts from `since`.
export function useStepTimer(timer: Timer) {
  const [run, setRun] = useState<{ banked: number; since?: number }>({ banked: 0 });
  const [now, setNow] = useState(Date.now);
  const elapsedAt = (time: number) =>
    run.banked + (run.since === undefined ? 0 : (time - run.since) / 1000);
  const state = timerAt(timer, elapsedAt(now));
  const running = run.since !== undefined && state.phase !== 'done';
  const started = run.since !== undefined || run.banked > 0;

  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => setNow(Date.now()), tickMs);
    return () => clearInterval(tick);
  }, [running]);

  // A buzz at each change between on, rest and done.
  const phase = `${state.rep}:${state.phase}`;
  const last = useRef(phase);
  useEffect(() => {
    if (last.current === phase) return;
    last.current = phase;
    if (!started) return;
    if (state.phase === 'done') haptics.success();
    else haptics.medium();
  }, [phase, started, state.phase]);

  const sample = () => {
    const current = Date.now();
    setNow(current);
    return { current, elapsed: elapsedAt(current) };
  };

  const span = state.phase === 'on' ? timer.on : state.phase === 'rest' ? timer.rest : 1;
  return {
    state,
    running,
    started,
    // 0 to 1 through the current phase.
    progress: state.phase === 'done' ? 1 : span ? 1 - state.left / span : 1,
    start: () => setRun(prev => ({ banked: prev.banked, since: sample().current })),
    pause: () => setRun({ banked: sample().elapsed }),
    skip: () => {
      const { current, elapsed } = sample();
      const banked = elapsed + timerAt(timer, elapsed).left;
      setRun(prev => ({ banked, since: prev.since === undefined ? undefined : current }));
    },
    reset: () => setRun({ banked: 0 }),
  };
}
