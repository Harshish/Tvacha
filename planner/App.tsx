import { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Platform, StatusBar, View } from 'react-native';
import { useFonts } from 'expo-font';
import { DisplayFace, displayFamily, serif } from './brand';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Guidance, { approvedStarter, starterSteps } from './Guidance';
import { readPlan, writeOccurrence, writePlan } from './planStorage';
import { dateKey, days, weekOrder, type Occurrence, type Plan, type Routine } from './planner';
import { RecipeDetails, RecipeEditor } from './Recipes';
import { syncReminders, watchReminderTaps } from './reminders';
import { reviewedStarter } from './reviewedContent';
import RoutineEditor from './RoutineEditor';
import Shopping, { IngredientPicker } from './Shopping';
import { Button, Card, Copy, Heading, Notice, Page, Row } from './ui';

import { ChapterTitle, Journal, Masthead, type Tab } from './Journal';
import { MotionProvider, Reveal } from './motion';
type Route = { screen: Tab } | { screen: 'routine' | 'routine-edit'; id: number }
  | { screen: 'recipe' | 'recipe-edit' | 'ingredients'; id: string } | { screen: 'occurrence'; id: number; date: string }
  | { screen: 'guidance' } | { screen: 'reviewed-copy'; id: number; stepId: number };
const home: Route = { screen: 'today' };
type CommitOptions = { occurrence?: Occurrence; reminders?: 'refresh' | 'enable' };
const scheduleLabel = (routine: Routine) => routine.days.length
  ? `${weekOrder.filter(day => routine.days.includes(day)).map(day => days[day]).join(', ')} · ${routine.time}`
  : 'Not scheduled';

function RoutineSteps({ steps, pick, copy }: {
  steps: Occurrence['steps']; pick?: (id: string) => void; copy?: (stepId: number) => void;
}) {
  return <>{steps.map((step, index) => <Card key={step.id}>
    <Heading>{index + 1}. {step.name}</Heading>
    {step.recipe ? <RecipeDetails recipe={step.recipe} /> : step.recipeId && <Copy>Recipe unavailable.</Copy>}
    {pick && step.recipe && step.recipe.ingredients.length > 0 && <Button label="Select ingredients for shopping"
      onPress={() => { if (step.recipe) pick(step.recipe.id); }} />}
    {!!step.note && <><Copy>Your step note</Copy><Copy>{step.note}</Copy></>}
    {copy && step.recipe && 'review' in step.recipe && <Button label="Make a personal copy" onPress={() => copy(step.id)} />}
  </Card>)}</>;
}

function Planner() {
  const [plan, setPlan] = useState<Plan>();
  const saved = useRef<Plan>(undefined);
  const [stack, setStack] = useState<Route[]>([home]);
  const [now, setNow] = useState(() => new Date());
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const [saveError, setSaveError] = useState('');
  const [reminderWarning, setReminderWarning] = useState('');
  const reminderQueue = useRef(Promise.resolve());
  const route = stack[stack.length - 1];
  const go = (next: Route) => setStack(current => [...current, next]);
  const replace = (next: Route) => setStack(current => [...current.slice(0, -1), next]);
  const back = () => setStack(current => current.length > 1 ? current.slice(0, -1) : current);

  function refreshReminders(next: Plan, askPermission = false) {
    reminderQueue.current = reminderQueue.current.then(async () => {
      try {
        setReminderWarning(await syncReminders(next, askPermission));
      } catch {
        setReminderWarning('Could not update phone reminders. Reopen Tvacha to retry. Your plan is saved.');
      }
    });
    return reminderQueue.current;
  }

  useEffect(() => {
    let active = true;
    readPlan().then(next => {
      if (!active) return;
      saved.current = next;
      setPlan(next);
      refreshReminders(next);
    }).catch(() => {
      if (active) setSaveError('Could not open your saved plan. Reopen Tvacha to retry. No data was changed.');
    });
    const timer = setInterval(() => setNow(new Date()), 15_000);
    const state = AppState.addEventListener('change', status => {
      if (status !== 'active') return;
      setNow(new Date());
      if (saved.current) refreshReminders(saved.current);
    });
    const unwatch = watchReminderTaps(id => setStack([home, { screen: 'routine', id }]), () => setStack([{ screen: 'shopping' }]));
    return () => { active = false; clearInterval(timer); state.remove(); unwatch(); };
  }, []);

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (writing.current) return true;
      if (stack.length === 1) return false;
      back();
      return true;
    });
    return () => listener.remove();
  }, [stack.length]);

  async function commit(next: Plan, done: () => void, { occurrence, reminders }: CommitOptions = {}) {
    if (writing.current) return;
    writing.current = true;
    setSaving(true);
    setSaveError('');
    try {
      const written = await (occurrence ? writeOccurrence(occurrence) : writePlan(next));
      if (!written) {
        setSaveError('This change is too large to save. Your previous plan is unchanged.');
        return;
      }
      saved.current = next;
      setPlan(next);
      if (reminders) await refreshReminders(next, reminders === 'enable');
      done();
    } catch {
      setSaveError('Could not save. Your previous plan is unchanged. Try again.');
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  if (!plan) return <Page><Heading>Tvacha</Heading>{saveError ? <Notice>{saveError}</Notice> : <Copy>Opening your plan…</Copy>}</Page>;
  const starter = approvedStarter(reviewedStarter);
  const starterRecipes = starter?.steps.flatMap(step => step.recipe ? [step.recipe] : []) ?? [];
  const recipeFor = (id?: string) => plan.recipes.find(item => item.id === id) ?? starterRecipes.find(item => item.id === id);
  const routine = route.screen === 'routine' || route.screen === 'routine-edit' || route.screen === 'reviewed-copy'
    ? plan.routines.find(item => item.id === route.id) : undefined;
  const recipe = route.screen === 'ingredients' ? recipeFor(route.id) : route.screen === 'recipe' || route.screen === 'recipe-edit'
    ? plan.recipes.find(item => item.id === route.id) : undefined;
  const personalId = `personal:${plan.recipes.length + 1}`;
  const createRoutine = () => go({ screen: 'routine-edit', id: plan.routines.length + 1 });
  const pick = (id: string) => go({ screen: 'ingredients', id });
  function addShopping(labels: string[], done: () => void) {
    if (!plan) return;
    void commit({ ...plan, shopping: [...plan.shopping, ...labels.map((label, i) => ({
      id: plan.shopping.length + i + 1, label, checked: false,
    }))] }, done);
  }
  const occurrenceFor = (id: number, date: string) => plan.history.find(item => item.routineId === id && item.date === date);
  const stepsFor = (item: Routine) => item.steps.map(step => ({ ...step, recipe: recipeFor(step.recipeId) }));
  function record(item: Routine, status: Occurrence['status']) {
    if (!plan) return;
    const current = new Date();
    const date = dateKey(current);
    if (!item.days.includes(current.getDay()) || occurrenceFor(item.id, date)) {
      setNow(current);
      return;
    }
    const occurrence: Occurrence = { routineId: item.id, date, time: item.time, name: item.name, status, steps: stepsFor(item) };
    void commit({ ...plan, history: [occurrence, ...plan.history] }, () => setNow(current), { occurrence });
  }
  const scheduled = plan.routines.filter(item => item.days.includes(now.getDay())).sort((a, b) => a.time.localeCompare(b.time));
  const open = (screen: Tab) => setStack([{ screen }]);
  let body;
  switch (route.screen) {
    case 'today':
    case 'routines': {
      const list = route.screen === 'today' ? scheduled : plan.routines;
      const entries = <>
        {list.length === 0 && <Copy>{route.screen === 'today' ? 'No routines scheduled for today.' : 'No routines yet.'}</Copy>}
        {list.map(item => <Card key={item.id}>
          <Button label={item.name} onPress={() => go({ screen: 'routine', id: item.id })} />
          <Copy>{scheduleLabel(item)}</Copy>
          {route.screen === 'today' && <Copy>{occurrenceFor(item.id, dateKey(now))?.status ?? 'Planned for today'}</Copy>}
        </Card>)}
      </>;
      body = <>
        {route.screen === 'today' ? <Journal now={now} schedule={entries} create={createRoutine} open={open}
          recipeCount={plan.recipes.length} shoppingCount={plan.shopping.filter(item => !item.checked).length} />
          : <><ChapterTitle title="Routines" folio="02" />{entries}<Button label="Create my routine" primary="add" onPress={createRoutine} /></>}
        {starter && <Button label="Start from a reviewed routine" onPress={() => go({ screen: 'guidance' })} />}
        {!plan.routines.length && <Copy>{Platform.OS === 'web'
          ? 'Saved only in this browser. Clearing site data can permanently erase your plan and recipes.'
          : 'Saved only on this phone. Clearing app data or losing this phone can permanently erase your plan and recipes.'}</Copy>}
      </>;
      break;
    }
    case 'routine-edit':
      body = <RoutineEditor key={route.id} saving={saving} recipes={plan.recipes} reviewed={starterRecipes} routine={routine ?? {
        id: route.id, name: '', steps: [], days: [], time: '20:00', reminder: false,
      }} save={(item, ask) => commit({ ...plan, routines: routine
        ? plan.routines.map(old => old.id === item.id ? item : old) : [...plan.routines, item],
      }, routine ? back : () => replace({ screen: 'routine', id: item.id }), { reminders: ask ? 'enable' : 'refresh' })} />;
      break;
    case 'routine': {
      const recorded = routine && occurrenceFor(routine.id, dateKey(now));
      const nextDay = routine?.days.length && Array.from({ length: 8 }, (_, offset) => {
        const date = new Date(now);
        date.setDate(date.getDate() + offset);
        return date;
      }).find(date => routine.days.includes(date.getDay()) && !occurrenceFor(routine.id, dateKey(date)));
      body = routine ? <>
        <Heading>{routine.name}</Heading>
        <Copy>{scheduleLabel(routine)}</Copy>
        {!!nextDay && <Copy>Next occurrence: {dateKey(nextDay)} · {routine.time}</Copy>}
        {recorded && <Card><Copy>{recorded.status} today</Copy>
          <Button label="View today's record" onPress={() => go({ screen: 'occurrence', id: routine.id, date: recorded.date })} />
        </Card>}
        <RoutineSteps steps={stepsFor(routine)} pick={pick} copy={stepId => go({ screen: 'reviewed-copy', id: routine.id, stepId })} />
        {!recorded && routine.days.includes(now.getDay()) && <Row>
          <Button label="Complete today" disabled={saving} onPress={() => record(routine, 'Completed')} />
          <Button label="Skip today" disabled={saving} onPress={() => record(routine, 'Skipped')} />
        </Row>}
        <Button label="Edit routine" disabled={saving} onPress={() => go({ screen: 'routine-edit', id: routine.id })} />
      </> : <Notice>This routine is no longer available.</Notice>;
      break;
    }
    case 'recipes':
      body = <><ChapterTitle title="Recipes" folio="03" />
        {plan.recipes.length === 0 && <Copy>No personal recipes yet.</Copy>}
        {plan.recipes.map(item => <Button key={item.id} label={item.name} onPress={() => go({ screen: 'recipe', id: item.id })} />)}
        <Button label="Create personal recipe" onPress={() => go({ screen: 'recipe-edit', id: personalId })} />
        <Button label="Create my routine" onPress={createRoutine} />
      </>;
      break;
    case 'recipe':
      body = recipe ? <>
        <RecipeDetails recipe={recipe} />
        {recipe.ingredients.length > 0 && <Button label="Select ingredients for shopping" onPress={() => pick(recipe.id)} />}
        <Button label="Edit personal recipe" onPress={() => go({ screen: 'recipe-edit', id: recipe.id })} />
      </> : <Notice>This recipe is no longer available.</Notice>;
      break;
    case 'recipe-edit':
      body = <RecipeEditor key={route.id} recipe={recipe ?? { id: route.id, name: '', ingredients: [], instructions: '' }}
        saving={saving} save={item => commit({ ...plan, recipes: recipe
          ? plan.recipes.map(old => old.id === item.id ? item : old) : [...plan.recipes, item],
        }, back)} />;
      break;
    case 'guidance':
      body = starter ? <Guidance starter={starter} saving={saving} create={createRoutine}
        preview={<RoutineSteps steps={starterSteps(starter)} />}
        adopt={() => {
          const item: Routine = { id: plan.routines.length + 1, name: starter.name, days: [], time: '20:00', reminder: false,
            steps: starterSteps(starter).map(({ id, name, note, recipeId }) => ({ id, name, note, recipeId })) };
          void commit({ ...plan, routines: [...plan.routines, item] }, () => replace({ screen: 'routine', id: item.id }));
        }} /> : <Notice>No reviewed starter is available.</Notice>;
      break;
    case 'reviewed-copy': {
      const original = recipeFor(routine?.steps.find(step => step.id === route.stepId)?.recipeId);
      body = routine && original && 'review' in original ? <RecipeEditor saving={saving} copy
        recipe={{ id: personalId, name: `${original.name} (personal)`, ingredients: original.ingredients, instructions: original.instructions }}
        save={item => commit({ ...plan, recipes: [...plan.recipes, item], routines: plan.routines.map(r => r.id !== routine.id ? r : {
          ...r, steps: r.steps.map(step => step.id === route.stepId ? { ...step, recipeId: item.id } : step),
        }) }, back)} /> : <Notice>This reviewed recipe is no longer available.</Notice>;
      break;
    }
    case 'ingredients':
      body = recipe ? <IngredientPicker recipe={recipe} saving={saving}
        add={labels => addShopping(labels, () => setStack([{ screen: 'shopping' }]))} /> : <Notice>This recipe is no longer available.</Notice>;
      break;
    case 'shopping':
      body = <Shopping items={plan.shopping} saving={saving} now={now} reminder={plan.shoppingReminder}
        add={(label, done) => addShopping([label], done)}
        check={id => commit({ ...plan, shopping: plan.shopping.map(item => item.id === id ? { ...item, checked: !item.checked } : item) }, () => {})}
        setReminder={(date, done) => commit({ ...plan, shoppingReminder: date }, done, {
          reminders: date !== undefined && (plan.shoppingReminder ?? 0) <= Date.now() ? 'enable' : 'refresh',
        })} />;
      break;
    case 'history':
      body = <><ChapterTitle title="History" folio="05" />
        {plan.history.length === 0 && <Copy>Completed and skipped occurrences will appear here.</Copy>}
        {[...plan.history].sort((a, b) => b.date.localeCompare(a.date)).map(item => <Card key={`${item.routineId}:${item.date}`}>
          <Copy>{item.date} · {item.time}</Copy>
          <Button label={`${item.name}, ${item.status}`} onPress={() => go({ screen: 'occurrence', id: item.routineId, date: item.date })} />
        </Card>)}
      </>;
      break;
    case 'occurrence': {
      const item = occurrenceFor(route.id, route.date);
      body = item ? <><Heading>{item.name}</Heading><Copy>{item.date} · {item.time} · {item.status}</Copy>
        <RoutineSteps steps={item.steps} />
      </> : <Notice>This occurrence is no longer available.</Notice>;
    }
  }
  return <Page wide={stack.length === 1} key={`${route.screen}:${'id' in route ? route.id : ''}`}>
    <StatusBar barStyle="dark-content" />
    <Masthead active={stack.length === 1 ? route.screen as Tab : undefined} open={open} back={back} saving={saving} />
    {!!saveError && <Notice>{saveError}</Notice>}
    {!!reminderWarning && <Notice>{reminderWarning}</Notice>}
    <Reveal><View style={{ gap: 18 }}>{body}</View></Reveal>
  </Page>;
}

export default function App() {
  const [loaded] = useFonts({ [displayFamily]: require('./assets/brand/fonts/TiroDevanagariSanskrit-Regular.ttf') });
  return <SafeAreaProvider><DisplayFace.Provider value={loaded ? displayFamily : serif}>
    <MotionProvider><Planner /></MotionProvider>
  </DisplayFace.Provider></SafeAreaProvider>;
}
