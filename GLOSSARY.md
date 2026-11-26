# Tvacha

Tvacha helps adults choose and follow Ayurvedic cosmetic skincare routines.

## Language

### Planning

**Routine**:
A reusable, strictly linear sequence of steps in the order a person plans to follow them, with its own days and time. Skipping it today does not change the plan.

**Step**:
A named skincare action that can appear in many routines, or more than once in one. Its name is unique ignoring case and surrounding spaces, and its content (note, recipe, timer) is the same wherever it appears.
_Avoid_: Node, card, task

**Timer**:
An optional part of a step: a number of reps, each an on-time followed by a rest-time, except the last rep, which has no rest.
_Avoid_: Alarm, countdown

**Occurrence**:
One dated instance of a routine being completed or skipped. It keeps the steps as they were then, so later edits to a step do not rewrite it.
_Avoid_: Session, log entry

### Recipes and review

**Reviewed recipe**:
A specific preparation that has safety sign-off for its stated use. The review does not extend to substitutions or changed instructions.

**Personal recipe**:
A private preparation recorded by the user, including a modified copy of a reviewed recipe. It carries no endorsement from Tvacha.

**Photo journal**:
A private, dated visual record a person can look back on. A side-by-side view is for the person to interpret, not an assessment of change.
_Avoid_: Skin scan, progress score

**Safety sign-off**:
A qualified reviewer's approval of a specific preparation for its stated use. It is not proof that the preparation works or that it is suitable for everyone.
_Avoid_: Clinically proven
