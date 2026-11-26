# Steps are shared across routines by unique name

A step is a library item identified by a unique name (case- and space-insensitive), and every routine that uses it shows the same note, recipe and timer. Editing a step changes it in every routine; a routine-specific variation is made by saving a template copy under a new name. This replaces the v1 spec's per-routine step note: one correction should apply everywhere, and a name the user chose is a clearer signal of "same thing" than a hidden per-placement override. Occurrences keep a copy of the steps as followed, so shared edits never rewrite history.

## Considered Options

- **Per-routine note on a shared step**: kept the v1 spec's promise, but made a step's content depend on where you looked at it, which the user rejected as confusing.
- **Steps owned by each routine (v1)**: no surprise edits, but the same step had to be retyped and corrected in every routine.
