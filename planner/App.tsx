import { startTransition, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, Platform, View } from 'react-native';
import { useFonts } from 'expo-font';
import { isRunningInExpoGo } from 'expo';
import * as NativeSplash from 'expo-splash-screen';
import { BrandFontsLoaded, displayFamily, journalFamily, space, usePalette } from './brand';
import { JournalSoundsProvider, useJournalSounds } from './JournalSounds';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Guidance, { approvedStarter, starterSteps } from './Guidance';
import { readPlan, writeOccurrence, writePlan } from './planStorage';
import StepTimer from './StepTimer';
import {
  dateKey, days, nameKey, newStepId, nextRoutineId, personalCopy, recipeKind, stepNamed, stepTimer, streak, timerLabel, weekOrder,
  type Occurrence, type Plan, type Routine, type Step,
} from './planner';
import { RecipeDetails, RecipeEditor } from './Recipes';
import { asRecipe, useLibrary } from './library';
import { LibraryRecipeDetail, RecipeLibrary } from './RecipeLibrary';
import { syncReminders, watchReminderTaps } from './reminders';
import { reviewedStarter } from './reviewedContent';
import RoutineGraph, { scheduleLabel, type Apply } from './RoutineGraph';
import Shopping, { IngredientPicker } from './Shopping';
import { Button, Card, Copy, Heading, Label, List, ListRow, Meta, Notice, Page, Pill, Row, Section, SectionTitle } from './ui';
import { EmptyState, HistoryRow, RoutineRow, TimelineItem, Toast } from './Widgets';
import { Entrance, Reveal } from './motion';
import { BrandSplash, LogoLoader } from './LogoMotion';

import { ChapterTitle, Eyebrow, Journal } from './Journal';
import { Masthead, TabBar, useWideNavigation, type Tab } from './Navigation';
import { ThemeProvider } from './Theme';
import { MotionProvider } from './motion';
// Keep the native bindu up until BrandSplash has drawn its first frame over it.
void NativeSplash.preventAutoHideAsync().catch(() => {});
if (!isRunningInExpoGo()) NativeSplash.setOptions({ fade: true, duration: 200 });

type Route = { screen: Tab } | { screen: 'routine' | 'routine-edit'; id: number }
  | { screen: 'recipe' | 'recipe-edit' | 'ingredients' | 'library' | 'library-copy'; id: string } | { screen: 'occurrence'; id: number; date: string }
  | { screen: 'guidance' } | { screen: 'reviewed-copy'; id: number; stepId: string };
const home = { screen: 'today' } as const;
const historyKey = (item: Occurrence) => `${item.routineId}:${item.date}`;
type CommitOptions = { occurrence?: Occurrence; reminders?: 'refresh' | 'enable'; toast?: string };
const dayLabel = (routine: Routine) => routine.days.length
  ? weekOrder.filter(day => routine.days.includes(day)).map(day => days[day]).join(', ') : 'Not scheduled';

// `timers` runs step timers: only while following a routine, never in a record.
function RoutineSteps({ steps, pick, copy, timers }: {
  steps: Occurrence['steps']; pick?: (id: string) => void; copy?: (stepId: string) => void; timers?: boolean;
}) {
  return <View>{steps.map((step, index) => <TimelineItem key={`${index}:${step.id}`} last={index === steps.length - 1}><Reveal delay={60 + index * 40}><Card>
    <Heading size="md">{index + 1}. {step.name}</Heading>
    {!!step.note && <View style={{ gap: 2 }}><Label icon="edit">Your step note</Label><Copy>{step.note}</Copy></View>}
    {step.timer && (timers ? <StepTimer name={step.name} timer={step.timer} /> : <Meta icon="clock">{timerLabel(step.timer)}</Meta>)}
    {step.recipe ? <RecipeDetails recipe={step.recipe} nested /> : step.recipeId && <Copy muted>Recipe unavailable.</Copy>}
    {(pick && step.recipe && step.recipe.ingredients.length > 0 || copy && step.recipe && 'review' in step.recipe) && <Row>
      {pick && step.recipe && step.recipe.ingredients.length > 0 && <Button label="Select ingredients for shopping" variant="accent"
        onPress={() => { if (step.recipe) pick(step.recipe.id); }} />}
      {copy && step.recipe && 'review' in step.recipe && <Button label="Make a personal copy" icon="edit" onPress={() => copy(step.id)} />}
    </Row>}
  </Card></Reveal></TimelineItem>)}</View>;
}

function Planner({ onReady }: { onReady: () => void }) {
  const [plan, setPlan] = useState<Plan>();
  const saved = useRef<Plan>(undefined);
  const [stack, setStack] = useState<Route[]>([home]);
  const [now, setNow] = useState(() => new Date());
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const [saveError, setSaveError] = useState('');
  const [reminderWarning, setReminderWarning] = useState('');
  const reminderQueue = useRef(Promise.resolve());
  const [toast, setToast] = useState<{ text: string; id: number }>();
  const t = usePalette();
  const wideNav = useWideNavigation();
  const { play } = useJournalSounds();
  const tvacha = useLibrary();
  // The library in the planner's shape.
  const tvachaRecipes = useMemo(() => tvacha.recipes.map(asRecipe), [tvacha.recipes]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), 2400);
    return () => clearTimeout(timer);
  }, [toast]);
  const opened = !!plan || !!saveError;
  useEffect(() => { if (opened) onReady(); }, [opened]);
  const route = stack[stack.length - 1];
  const records = plan?.history;
  const history = useMemo(() => route.screen === 'history' && records ? [...records].sort((a, b) => b.date.localeCompare(a.date)) : [],
    [route.screen, records]);
  // Navigation renders the next screen as a transition, so press feedback, the tab pill and haptics land first.
  // Only pushed screens play their entrance; tab switches and Back show the screen at rest.
  const [entrance, setEntrance] = useState(true);
  const navigate = (update: (current: Route[]) => Route[], rise: boolean) => startTransition(() => { setEntrance(rise); setStack(update); });
  const go = (next: Route) => navigate(current => [...current, next], true);
  const replace = (next: Route) => setStack(current => [...current.slice(0, -1), next]);
  const back = () => navigate(current => current.length > 1 ? current.slice(0, -1) : current, false);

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
    const timer = setInterval(() => {
      const next = new Date();
      const reminder = saved.current?.shoppingReminder;
      setNow(prev => dateKey(prev) !== dateKey(next) || (reminder !== undefined && +prev < reminder && +next >= reminder) ? next : prev);
    }, 15_000);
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
      // Android convention: back from another tab returns to Today before leaving the app.
      if (stack.length === 1) { if (stack[0].screen === 'today') return false; setStack([home]); return true; }
      back();
      return true;
    });
    return () => listener.remove();
  }, [stack]);

  // No try/finally here: the React Compiler can't yet lower `finally`, and it would skip this whole component.
  async function commit(next: Plan, done: () => void, options: CommitOptions = {}) {
    if (writing.current) return;
    writing.current = true;
    setSaving(true);
    setSaveError('');
    const error = await persist(next, done, options).catch(() => 'Could not save. Your previous plan is unchanged. Try again.');
    writing.current = false;
    setSaving(false);
    if (error) setSaveError(error);
  }

  // Resolves to an error message when nothing was written.
  async function persist(next: Plan, done: () => void, { occurrence, reminders, toast: message }: CommitOptions) {
    const written = await (occurrence ? writeOccurrence(occurrence) : writePlan(next));
    if (!written) return 'This change is too large to save. Your previous plan is unchanged.';
    saved.current = next;
    setPlan(next);
    play('pencil');
    if (reminders) await refreshReminders(next, reminders === 'enable');
    done();
    if (message) setToast({ text: message, id: Date.now() });
    return undefined;
  }

  if (!plan) return <Page><Heading>Tvacha</Heading>{saveError ? <Notice>{saveError}</Notice>
    : <View style={{ alignItems: 'center', gap: 16, paddingVertical: 48 }}><LogoLoader size={89} label="Opening your plan" />
      <Copy muted>Opening your plan…</Copy></View>}</Page>;
  const starter = approvedStarter(reviewedStarter);
  const starterRecipes = starter?.steps.flatMap(step => step.recipe ? [step.recipe] : []) ?? [];
  const library = route.screen === 'library' || route.screen === 'library-copy' ? tvacha.recipes.find(item => item.id === route.id) : undefined;
  // Recipes the app supplies, as opposed to the person's own.
  const shared = [...starterRecipes, ...tvachaRecipes];
  const recipeFor = (id?: string) => plan.recipes.find(item => item.id === id) ?? shared.find(item => item.id === id);
  const routine = route.screen === 'routine' || route.screen === 'routine-edit' || route.screen === 'reviewed-copy'
    ? plan.routines.find(item => item.id === route.id) : undefined;
  const recipe = route.screen === 'ingredients' ? recipeFor(route.id) : route.screen === 'recipe' || route.screen === 'recipe-edit'
    ? plan.recipes.find(item => item.id === route.id) : undefined;
  const personalId = `personal:${plan.recipes.length + 1}`;
  const createRoutine = () => go({ screen: 'routine-edit', id: nextRoutineId(plan) });
  const apply: Apply = (next, { done = () => {}, ...options } = {}) => { void commit(next, done, options); };
  const pick = (id: string) => go({ screen: 'ingredients', id });
  function addShopping(labels: string[], done: () => void) {
    if (!plan) return;
    void commit({ ...plan, shopping: [...plan.shopping, ...labels.map((label, i) => ({
      id: plan.shopping.length + i + 1, label, checked: false,
    }))] }, done, { toast: labels.length === 1 ? 'Added to your list' : `${labels.length} items added to your list` });
  }
  const occurrenceFor = (id: number, date: string) => plan.history.find(item => item.routineId === id && item.date === date);
  const stepsFor = (item: Routine) => item.steps.flatMap(id => {
    const step = plan.steps.find(entry => entry.id === id);
    const recipe = recipeFor(step?.recipeId);
    return step ? [{ ...step, timer: stepTimer(step, recipe), recipe }] : [];
  });
  function record(item: Routine, status: Occurrence['status']) {
    if (!plan) return;
    const current = new Date();
    const date = dateKey(current);
    if (!item.days.includes(current.getDay()) || occurrenceFor(item.id, date)) {
      setNow(current);
      return;
    }
    const occurrence: Occurrence = { routineId: item.id, date, time: item.time, name: item.name, status, steps: stepsFor(item) };
    void commit({ ...plan, history: [occurrence, ...plan.history] }, () => setNow(current),
      { occurrence, toast: status === 'Completed' ? 'Marked complete for today' : 'Skipped for today' });
  }
  // A routine without steps has nothing to follow yet.
  const active = plan.routines.filter(item => item.steps.length > 0);
  const scheduled = active.filter(item => item.days.includes(now.getDay())).sort((a, b) => a.time.localeCompare(b.time));
  const open = (screen: Tab) => {
    if (route.screen !== screen) play('page');
    navigate(() => [{ screen }], false);
  };
  let body;
  switch (route.screen) {
    case 'today':
    case 'routines': {
      const list = route.screen === 'today' ? scheduled : plan.routines;
      const isToday = route.screen === 'today';
      const entries = list.length === 0
        ? <Card>{isToday
          ? <EmptyState title="Nothing scheduled today" body="Routines scheduled for this weekday appear here." />
          : <EmptyState title="No routines yet" color={t.accent} body="Add steps, pick days and a time, and Tvacha records each day." />}</Card>
        : <List>{list.map(item => <RoutineRow key={item.id} routine={item} schedule={dayLabel(item)}
          status={isToday ? occurrenceFor(item.id, dateKey(now))?.status ?? 'Planned' : undefined}
          onPress={() => go({ screen: isToday ? 'routine' : 'routine-edit', id: item.id })} />)}</List>;
      const extras = (starter || !plan.routines.length) && <>
        {starter && <Row><Button label="Start from a reviewed routine" variant="accent" icon="book" onPress={() => go({ screen: 'guidance' })} /></Row>}
        {!plan.routines.length && <Notice tone="info">{Platform.OS === 'web'
          ? 'Saved only in this browser. Clearing site data can permanently erase your plan and recipes.'
          : 'Saved only on this phone. Clearing app data or losing this phone can permanently erase your plan and recipes.'}</Notice>}
      </>;
      const done = scheduled.filter(item => occurrenceFor(item.id, dateKey(now))?.status === 'Completed').length;
      body = isToday ? <Journal now={now} schedule={entries} count={scheduled.length} create={createRoutine}
        createRecipe={() => go({ screen: 'recipe-edit', id: personalId })} open={open} routines={active} history={plan.history}
        done={done} total={scheduled.length} streak={streak(plan.history, now)} extras={extras || undefined}
        recipeCount={plan.recipes.length} shoppingCount={plan.shopping.filter(item => !item.checked).length} />
        : <><ChapterTitle title="Routines" hindi="दिनचर्या" eyebrow="Daily practice" color={t.accent} sprig="aloe" detail="Each routine with its steps, days and time." />
          <Reveal delay={80}>{entries}</Reveal>
          <Row><Button label="Create my routine" primary="add" onPress={createRoutine} /></Row>
          {extras}</>;
      break;
    }
    case 'routine-edit':
      body = <RoutineGraph key={route.id} id={route.id} plan={plan} shared={shared} offered={tvachaRecipes} saving={saving} apply={apply}
        removed={() => navigate(current => [current[0]], false)} />;
      break;
    case 'routine': {
      const recorded = routine && occurrenceFor(routine.id, dateKey(now));
      const nextDay = routine?.days.length && routine.steps.length > 0 && Array.from({ length: 8 }, (_, offset) => {
        const date = new Date(now);
        date.setDate(date.getDate() + offset);
        return date;
      }).find(date => routine.days.includes(date.getDay()) && !occurrenceFor(routine.id, dateKey(date)));
      const due = !recorded && !!routine?.steps.length && routine.days.includes(now.getDay());
      body = routine ? <>
        <View style={{ gap: 10 }}>
          <Eyebrow label="Routine" />
          <Reveal delay={50}><Heading size="xl">{routine.name}</Heading></Reveal>
          <Row>
            <Meta icon="calendar">{scheduleLabel(routine)}</Meta>
            {routine.reminder && <Pill tone="planned" icon="bell" label="Reminder on" />}
          </Row>
          {!!nextDay && <Meta icon="clock">Next occurrence: {dateKey(nextDay)} · {routine.time}</Meta>}
        </View>
        {recorded && <Card style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <Pill tone={recorded.status === 'Completed' ? 'done' : 'skipped'} icon={recorded.status === 'Completed' ? 'check' : 'skip'} label="Today" />
          <View style={{ flex: 1, minWidth: 140 }}><Copy>{recorded.status} today</Copy></View>
          <Button label="View today's record" variant="accent" onPress={() => go({ screen: 'occurrence', id: routine.id, date: recorded.date })} />
        </Card>}
        {due && <Card style={{ gap: 12 }}>
          <Label icon="today">Due today</Label>
          <Row>
            <Button label="Complete today" icon="check" variant="solid" disabled={saving} onPress={() => record(routine, 'Completed')} />
            <Button label="Skip today" icon="skip" disabled={saving} onPress={() => record(routine, 'Skipped')} />
          </Row>
        </Card>}
        <SectionTitle label={`${routine.steps.length} ${routine.steps.length === 1 ? 'step' : 'steps'}`} title="Sequence" />
        {routine.steps.length === 0 && <Copy muted>No steps yet. Edit the routine to add one.</Copy>}
        <RoutineSteps timers steps={stepsFor(routine)} pick={pick} copy={stepId => go({ screen: 'reviewed-copy', id: routine.id, stepId })} />
        <Row><Button label="Edit routine" icon="edit" disabled={saving} onPress={() => go({ screen: 'routine-edit', id: routine.id })} /></Row>
      </> : <Notice>This routine is no longer available.</Notice>;
      break;
    }
    case 'recipes':
      body = <><ChapterTitle title="Recipes" hindi="विधियाँ" eyebrow="Preparations" color={t.sage} sprig="amla"
        detail={tvacha.recipes.length || tvacha.status !== 'ready' ? 'Fresh preparations from the kitchen, and your own recipes for any routine step.'
          : 'Personal preparations you can attach to any routine step.'} />
        {tvacha.recipes.length > 0 ? <>
          <RecipeLibrary recipes={tvacha.recipes} now={now} open={id => go({ screen: 'library', id })} />
          <SectionTitle label="Your notebook" title="Personal recipes" />
        </> : tvacha.status === 'loading' ? <Copy muted>Loading Tvacha recipes…</Copy>
          : tvacha.status === 'unavailable' && <>
            <Notice>Could not load Tvacha recipes. Check your connection and try again. Your own recipes are below.</Notice>
            <Row><Button label="Try again" onPress={tvacha.retry} /></Row>
            <SectionTitle label="Your notebook" title="Personal recipes" />
          </>}
        <Reveal delay={80}>{plan.recipes.length === 0
          ? <Card><EmptyState title="No personal recipes yet" sprig="amla" color={t.sage} body="Save a preparation once and reuse it in any routine." /></Card>
          : <List>{plan.recipes.map(item => <ListRow key={item.id} icon="recipes" color={t.sage} title={item.name}
            detail={`${item.ingredients.length} ${item.ingredients.length === 1 ? 'ingredient' : 'ingredients'} · Personal`}
            onPress={() => go({ screen: 'recipe', id: item.id })} />)}</List>}</Reveal>
        <Row><Button label="Create personal recipe" primary="add" onPress={() => go({ screen: 'recipe-edit', id: personalId })} /></Row>
      </>;
      break;
    case 'library':
      body = library ? <LibraryRecipeDetail recipe={library} pick={() => pick(library.id)}
        copy={() => go({ screen: 'library-copy', id: library.id })} /> : <Notice>This recipe is no longer available.</Notice>;
      break;
    case 'library-copy':
      body = library ? <RecipeEditor saving={saving} copy recipe={personalCopy(asRecipe(library), personalId)}
        save={item => commit({ ...plan, recipes: [...plan.recipes, item] }, () => replace({ screen: 'recipe', id: item.id }),
          { toast: 'Personal copy saved' })} />
        : <Notice>This recipe is no longer available.</Notice>;
      break;
    case 'recipe':
      body = recipe ? <>
        <RecipeDetails recipe={recipe} />
        <Row>
          {recipe.ingredients.length > 0 && <Button label="Select ingredients for shopping" variant="accent" onPress={() => pick(recipe.id)} />}
          <Button label="Edit personal recipe" icon="edit" onPress={() => go({ screen: 'recipe-edit', id: recipe.id })} />
        </Row>
      </> : <Notice>This recipe is no longer available.</Notice>;
      break;
    case 'recipe-edit':
      body = <RecipeEditor key={route.id} recipe={recipe ?? { id: route.id, name: '', ingredients: [], instructions: '' }}
        saving={saving} save={item => commit({ ...plan, recipes: recipe
          ? plan.recipes.map(old => old.id === item.id ? item : old) : [...plan.recipes, item],
        }, back, { toast: 'Recipe saved' })} />;
      break;
    case 'guidance':
      body = starter ? <Guidance starter={starter} saving={saving} create={createRoutine}
        preview={<RoutineSteps steps={starterSteps(starter)} />}
        adopt={() => {
          // Reuse an identical library step; otherwise keep the reviewed step intact under a free name.
          let steps = plan.steps;
          const renamed: string[] = [];
          const ids = starter.steps.map(({ name, recipe }) => {
            for (let n = 1; ; n++) {
              const label = n === 1 ? name : `${name} (${n})`;
              const same = stepNamed(steps, label);
              if (same && !same.note && !same.timer && same.recipeId === recipe?.id) return same.id;
              if (same) continue;
              if (n > 1) renamed.push(`${name} is ${label}`);
              const step: Step = { id: newStepId(), name: label, note: '', recipeId: recipe?.id };
              steps = [...steps, step];
              return step.id;
            }
          });
          let name = starter.name;
          for (let n = 2; plan.routines.some(item => nameKey(item.name) === nameKey(name)); n++) name = `${starter.name} (${n})`;
          const item: Routine = { id: nextRoutineId(plan), name, days: [], time: '20:00', reminder: false, steps: ids };
          void commit({ ...plan, steps, routines: [...plan.routines, item] }, () => replace({ screen: 'routine', id: item.id }),
            { toast: renamed.length ? `Routine added. ${renamed.join('; ')} here.` : 'Routine added' });
        }} /> : <Notice>No reviewed starter is available.</Notice>;
      break;
    case 'reviewed-copy': {
      const step = routine?.steps.includes(route.stepId) ? plan.steps.find(item => item.id === route.stepId) : undefined;
      const original = recipeFor(step?.recipeId);
      const sharedBy = plan.routines.filter(item => step && item.steps.includes(step.id)).map(item => item.name);
      body = step && original && recipeKind(original) === 'reviewed' ? <>
        {sharedBy.length > 1 && <Notice tone="info">{`The step ${step.name} is used in ${sharedBy.join(', ')}. The copy replaces the reviewed recipe in all of them.`}</Notice>}
        <RecipeEditor saving={saving} copy
          recipe={personalCopy(original, personalId)}
          save={item => commit({ ...plan, recipes: [...plan.recipes, item],
            steps: plan.steps.map(entry => entry.id === step.id ? { ...entry, recipeId: item.id } : entry) }, back, { toast: 'Personal copy saved' })} />
      </> : <Notice>This reviewed recipe is no longer available.</Notice>;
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
          toast: date === undefined ? 'Shopping reminder off' : 'Shopping reminder set',
        })} />;
      break;
    case 'history':
      body = <><ChapterTitle title="History" hindi="इतिहास" eyebrow="Journal" color={t.sand} sprig="turmeric" detail="Each day you completed or skipped a routine." />
        {plan.history.length === 0 && <Card><EmptyState title="No history yet" sprig="turmeric" color={t.sand}
          body="Completed and skipped occurrences will appear here." /></Card>}
      </>;
      break;
    case 'occurrence': {
      const item = occurrenceFor(route.id, route.date);
      body = item ? <><View style={{ gap: 10 }}><Eyebrow label="Journal record" /><Heading size="xl">{item.name}</Heading>
        <Row><Meta icon="calendar">{item.date} · {item.time}</Meta>
          <Pill tone={item.status === 'Completed' ? 'done' : 'skipped'} icon={item.status === 'Completed' ? 'check' : 'skip'} label={item.status} /></Row></View>
        <RoutineSteps steps={item.steps} />
      </> : <Notice>This occurrence is no longer available.</Notice>;
    }
  }
  const bleed = route.screen === 'today';
  const notices = (saveError || reminderWarning) && <>
    {!!saveError && <Notice>{saveError}</Notice>}
    {!!reminderWarning && <Notice>{reminderWarning}</Notice>}
  </>;
  // Editors keep focus: no tab bar while a form may hold unsaved changes.
  const editing = route.screen === 'recipe-edit' || route.screen === 'library-copy' || route.screen === 'routine-edit' && !routine;
  return <Entrance.Provider value={entrance}><Page<Occurrence> bleed={bleed} contentKey={`${route.screen}:${'id' in route ? route.id : ''}:${stack.length}`}
    header={<Masthead active={stack[0].screen as Tab} open={open} back={stack.length > 1 ? back : undefined} saving={saving} />}
    footer={!wideNav && !editing && <TabBar active={stack[0].screen as Tab} open={open} disabled={saving} />}
    overlay={<Toast message={toast} />}
    list={route.screen === 'history' ? { data: history, keyExtractor: historyKey, renderItem: ({ item, index }) =>
      <HistoryRow item={item} first={index === 0} last={index === history.length - 1}
        onPress={() => go({ screen: 'occurrence', id: item.routineId, date: item.date })} /> } : undefined}>
    {bleed ? <>{notices && <Section style={{ paddingTop: 8 }}>{notices}</Section>}{body}</>
      : <View style={{ gap: space.xl }}>{notices}{body}</View>}
  </Page></Entrance.Provider>;
}

export default function App() {
  const [loaded, fontError] = useFonts({
    [displayFamily]: require('./assets/brand/fonts/TiroDevanagariSanskrit-Regular.ttf'),
    [journalFamily]: require('./assets/brand/fonts/kalam/Kalam-Regular.ttf'),
  });
  const [opened, setOpened] = useState(false);
  const [splash, setSplash] = useState(true);
  return <SafeAreaProvider><BrandFontsLoaded.Provider value={loaded}><JournalSoundsProvider>
    <ThemeProvider><MotionProvider><View style={{ flex: 1 }}>
      <Planner onReady={() => setOpened(true)} />
      {splash && <BrandSplash ready={opened && (loaded || !!fontError)} onDone={() => setSplash(false)} />}
    </View></MotionProvider></ThemeProvider>
  </JournalSoundsProvider></BrandFontsLoaded.Provider></SafeAreaProvider>;
}
