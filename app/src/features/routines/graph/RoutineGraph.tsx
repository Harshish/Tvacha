import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { findStep } from '@/domain/plan';
import {
  deleteRoutine,
  insertStep,
  moveStep,
  removeStepAt,
  replaceRoutine,
  updateStep,
} from '@/domain/routines';
import type { Plan, Routine, Step } from '@/domain/types';
import { Reveal } from '@/motion';
import { haptics } from '@/services/haptics';
import { useCatalog, useKnownRecipes } from '@/state/CatalogContext';
import { usePlan } from '@/state/PlanContext';
import { Copy, Eyebrow, Heading, Notice, Sheet } from '@/ui';

import { DeleteRoutine } from './DeleteRoutine';
import { AddNode } from './nodes/AddNode';
import { Edge } from './nodes/Edge';
import { StartNode } from './nodes/StartNode';
import { StepNode } from './nodes/StepNode';
import { RoutineSettings } from './RoutineSettings';
import { StepForm } from './StepForm';
import { StepMenu } from './StepMenu';

type SheetState =
  | { kind: 'settings' }
  | { kind: 'add'; at: number }
  | { kind: 'edit'; stepId: string }
  | { kind: 'menu'; index: number };

// A dangling id still gets a menu, so it can be removed.
const missingStep: Step = { id: '', name: 'Missing step', note: '' };

// The routine as a linear graph: a Start node holding its settings, then one node per step joined by arrows.
// Every change goes through one sheet whose content changes: iOS cannot present a second modal while the first is
// closing. `onDeleted` leaves the editor once the routine is gone.
export function RoutineGraph({ routine, onDeleted }: { routine: Routine; onDeleted: () => void }) {
  const { plan, saving, commit } = usePlan();
  const { tvachaRecipes } = useCatalog();
  const known = useKnownRecipes();
  const [sheet, setSheet] = useState<SheetState>();
  // The step just added, so it and its arrow spring in.
  const [fresh, setFresh] = useState<{ index: number; nonce: number }>();
  const close = () => setSheet(undefined);
  const others = plan.routines.filter(item => item.id !== routine.id);
  const addAt = (at: number) => setSheet({ kind: 'add', at });

  function insert(stepId: string, at: number, newStep?: Step) {
    commit(insertStep(plan, routine, stepId, at, newStep), {
      reminders: 'refresh',
      done: () => {
        haptics.light();
        setFresh({ index: at, nonce: Date.now() });
        close();
      },
    });
  }
  const saveStep = (next: Plan, toast: string) => commit(next, { toast, done: close });

  const menuStep =
    sheet?.kind === 'menu'
      ? (findStep(plan, routine.steps[sheet.index]) ?? missingStep)
      : undefined;
  const editStep = sheet?.kind === 'edit' ? findStep(plan, sheet.stepId) : undefined;
  const title =
    sheet?.kind === 'settings'
      ? 'Routine settings'
      : editStep
        ? `Edit ${editStep.name}`
        : menuStep
          ? menuStep.name
          : 'New step';
  const open =
    !!sheet && (sheet.kind === 'settings' || sheet.kind === 'add' || !!editStep || !!menuStep);

  return (
    <>
      <View style={{ gap: 8 }}>
        <Eyebrow label="Routine" />
        <Reveal delay={50}>
          <Heading size="xl">{routine.name}</Heading>
        </Reveal>
      </View>
      <Copy small muted>
        {routine.steps.length
          ? 'Hold a step to edit, move or remove it. Tap an arrow to insert one there.'
          : 'Add the first step from Start.'}
      </Copy>
      <View style={s.canvas}>
        <StartNode
          routine={routine}
          disabled={saving}
          add={() => addAt(0)}
          onPress={() => setSheet({ kind: 'settings' })}
        />
        {routine.steps.map((stepId, index) => {
          const step = findStep(plan, stepId);
          const grow = fresh?.index === index ? fresh.nonce : undefined;
          return (
            <View key={`${index}:${stepId}:${grow ?? ''}`} style={s.link}>
              <Edge
                label={`Insert step before step ${index + 1}`}
                grow={grow}
                disabled={saving}
                onPress={() => addAt(index)}
              />
              <StepNode
                position={index + 1}
                step={step}
                recipe={known.find(r => r.id === step?.recipeId)}
                grow={grow}
                disabled={saving}
                add={() => addAt(index + 1)}
                hold={() => setSheet({ kind: 'menu', index })}
              />
            </View>
          );
        })}
        <Edge tail />
        <AddNode
          position={routine.steps.length + 1}
          disabled={saving}
          onPress={() => addAt(routine.steps.length)}
        />
      </View>
      {routine.steps.length === 0 && (
        <Notice tone="info">A routine appears on Today once it has a step.</Notice>
      )}

      <DeleteRoutine
        name={routine.name}
        saving={saving}
        confirm={() =>
          commit(deleteRoutine(plan, routine.id), {
            reminders: 'refresh',
            toast: 'Routine deleted',
            done: onDeleted,
          })
        }
      />

      <Sheet open={open} close={close} title={title}>
        {sheet?.kind === 'settings' && (
          <RoutineSettings
            routine={routine}
            others={others}
            saving={saving}
            save={(item, ask) =>
              commit(replaceRoutine(plan, item), {
                reminders: ask ? 'enable' : 'refresh',
                toast: 'Routine saved',
                done: close,
              })
            }
          />
        )}
        {(sheet?.kind === 'add' || editStep) && (
          <StepForm
            key={editStep?.id ?? 'add'}
            plan={plan}
            known={known}
            offered={tvachaRecipes}
            saving={saving}
            editing={editStep}
            use={stepId => {
              if (sheet?.kind === 'add') insert(stepId, sheet.at);
            }}
            save={step => {
              if (editStep) saveStep(updateStep(plan, step), 'Step saved');
              else if (sheet?.kind === 'add') insert(step.id, sheet.at, step);
            }}
          />
        )}
        {menuStep && sheet?.kind === 'menu' && (
          <StepMenu
            canEdit={!!menuStep.id}
            first={sheet.index === 0}
            last={sheet.index === routine.steps.length - 1}
            saving={saving}
            edit={() => setSheet({ kind: 'edit', stepId: menuStep.id })}
            move={offset => commit(moveStep(plan, routine, sheet.index, offset), { done: close })}
            remove={() =>
              commit(removeStepAt(plan, routine, sheet.index), {
                reminders: 'refresh',
                done: close,
                toast: 'Step removed',
              })
            }
          />
        )}
      </Sheet>
    </>
  );
}

const s = StyleSheet.create({
  canvas: { alignItems: 'center', paddingVertical: 8 },
  link: { width: '100%', alignItems: 'center' },
});
