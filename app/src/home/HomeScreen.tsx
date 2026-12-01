import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { useNavigator } from '@/navigation/routes';
import { Celebration } from '@/play/Celebration';
import { dayKey, dayNumber, dayProgress, energyFor, toggle, type DoneLog } from '@/play/progress';
import { RitualStats } from '@/play/RitualStats';
import { streak, upNext, weekProgress, weekTotals } from '@/play/stats';
import { loadDoneLog, saveDoneLog } from '@/play/store';
import { fetchRecipes } from '@/recipes/api';
import { RoutineList } from '@/routines/components/RoutineList';
import { dueOn } from '@/routines/schedule';
import { loadRoutines, type Routine } from '@/routines/store';
import { layout } from '@/theme';

import { NotebookBand } from './components/NotebookBand';
import { ScheduleBand } from './components/ScheduleBand';
import { TodayHero } from './components/TodayHero';
import { UpNextCard } from './components/UpNextCard';

// The journal's front page: today's energy, today's routines to run or tick off, then the notebook.
export function HomeScreen() {
  const { go, openTab } = useNavigator();
  const { width, fontScale } = useWindowDimensions();
  const wide = width / fontScale >= layout.wideNavigation;
  const [routines, setRoutines] = useState<Routine[]>();
  // Undefined until loaded, so an early tick can't overwrite the saved log.
  const [saved, setLog] = useState<DoneLog>();
  const [recipeCount, setRecipeCount] = useState<number>();
  const [celebrating, setCelebrating] = useState(false);
  useEffect(() => {
    loadRoutines().then(setRoutines, () => setRoutines([]));
    loadDoneLog().then(setLog, () => setLog({}));
    fetchRecipes().then(
      recipes => setRecipeCount(recipes.length),
      () => {},
    );
  }, []);

  const now = new Date();
  const all = routines ?? [];
  // Only the routines meant for today's weekday.
  const list = all.filter(item => dueOn(item, now));
  const log = saved ?? {};
  const today = dayKey(now);
  const progress = dayProgress(list, log, today);
  const day = dayNumber(log, today);
  const next = upNext(list, progress.done, now);
  const totals = weekTotals(all, log, now);

  const tick = (id: string) => {
    if (!saved) return;
    const next = toggle(saved, today, id);
    setLog(next);
    void saveDoneLog(next).catch(() => {});
    if (!progress.complete && dayProgress(list, next, today).complete) setCelebrating(true);
  };

  const nextState = !all.length ? 'empty' : !list.length ? 'free' : next ? 'next' : 'done';
  return (
    <>
      <TodayHero
        now={now}
        wide={wide}
        // The quiet Up next card brings its own Mor; otherwise Mor waves hello from the hero.
        greet={!!routines && nextState === 'next'}
        onCreate={all.length ? () => go({ screen: 'routine' }) : undefined}
        upNext={
          routines && (
            <UpNextCard
              routine={next}
              state={nextState}
              onStart={item => go({ screen: 'run', id: item.id })}
              onCreate={() => go({ screen: 'routine' })}
            />
          )
        }
        stats={
          <RitualStats
            earned={progress.earned}
            goal={progress.goal}
            complete={progress.complete}
            routineCount={routines?.length}
            week={weekProgress(all, log, now)}
            streak={streak(log, now)}
            minutes={totals.minutes}
            done={totals.done}
          />
        }
      />
      <ScheduleBand
        title={
          progress.complete
            ? 'All done for today!'
            : list.length
              ? `${progress.left} ${progress.left === 1 ? 'routine' : 'routines'} left for today!`
              : 'Your routines'
        }
        detail={list.length ? `${list.length - progress.left} of ${list.length} done` : ''}
      >
        <RoutineList
          routines={list}
          open={item => go({ screen: 'run', id: item.id })}
          empty={
            all.length
              ? { title: 'Nothing due today', body: 'Your routines are set for other days.' }
              : undefined
          }
          check={item => ({
            done: progress.done.has(item.id),
            energy: energyFor(item),
            onToggle: () => tick(item.id),
          })}
        />
      </ScheduleBand>
      <NotebookBand
        recipeCount={recipeCount}
        routineCount={all.length}
        openRecipes={() => openTab('recipes')}
        openRoutines={() => openTab('routines')}
      />
      <Celebration
        visible={celebrating}
        day={day}
        energy={progress.earned}
        onClose={() => setCelebrating(false)}
      />
    </>
  );
}
