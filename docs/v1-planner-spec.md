# Tvacha v1: offline skincare routine planner

## Problem Statement

“I already have a skincare routine. The steps are in a note, the reminder is in my calendar, and the ingredients I need are in neither when I’m at the shop.” Someone starting from a family recipe needs a way to organize it, not a skin assessment. A beginner looking for guidance also needs to know which preparations Tvacha has reviewed and which are simply personal notes.

## Solution

Give English-speaking adults in the Netherlands a private planner that works on one phone without an account. A user can create “Sunday evening,” arrange its steps, attach a recipe and notes, and choose a reminder. On Sunday, Today opens the steps in order. If an ingredient is missing, the user can send it to a shopping list that still works in the shop without reception.

**Release criterion:** On a fresh offline installation with no reviewed content, a user can create a recipe and routine, schedule it, complete or skip an occurrence, and shop from its ingredients. The saved plan and history survive closing and reopening the app. Neither a photo nor notification permission is required to use the planner.

## User Stories

**Create and reuse**

1. As a first-time user, I want to choose “Create my routine” immediately, so that I can plan without registering, taking a selfie, or answering skin questions.
2. As a user with an established routine, I want to name multiple routines, so that I can distinguish my morning steps from my Sunday evening steps.
3. As a routine author, I want to build the routine as a chain of steps from a Start node, pulling a node down and releasing to add the next step after it, tapping the Add step node to append one, tapping an arrow to insert one between two others, and long-pressing a step to edit, move, or remove it, so that the visual sequence matches what I actually do.
4. As a routine author, I want to save a step without a recipe, so that an ordinary action can sit alongside a preparation.
5. As a recipe keeper, I want to save a personal recipe with its name, ingredients, amounts where known, and instructions, so that I can follow it and select ingredients for shopping.
6. As a routine author, I want to attach a saved recipe to a step in more than one routine, so that I need not retype the same preparation.
7. As a routine author, I want to reuse a step I already made by its name, or use it as a template for a new step with a different name, so that a shared step is corrected once and a variation stays separate.
7a. As a routine author, I want editing a step to show which routines use it and to update all of them, so that I know what a change affects.
7b. As a user, I want to give a step a timer of repeated on-time and rest-time, with no rest after the last rep, so that I can follow timed steps without a separate app.
8. As a recipe keeper, I want an edit to my personal recipe to appear in future uses across routines, so that I need only make a correction once.
9. As a returning user, I want a completed occurrence to show the recipe and steps I followed then, so that later edits do not rewrite my history.

**Follow a routine**

10. As a planner, I want to choose days and a time for a routine, so that Today shows it when it is due.
11. As a user, I want one optional recurring reminder per routine, so that I am prompted to start without getting an alarm for every step.
12. As a user receiving a reminder, I want tapping it to open the corresponding routine, so that I do not have to search for it.
13. As a user who declines notifications, I want Today and my schedule to keep working, so that a phone permission does not decide whether I can follow my plan.
14. As a user following a routine, I want to see the steps in order with their recipes and notes, so that I can follow them without leaving the routine.
15. As a user, I want to mark today's occurrence complete or skipped, so that I can record what happened without changing the next occurrence.
16. As a user whose availability changes, I want to reschedule or turn off a reminder, so that the old notification does not keep firing.
16a. As a user, I want to delete a routine I no longer follow, so that it stops appearing and reminding me while its past records stay in History.

**Shop and keep records**

17. As a shopper, I want to send only the ingredients I am missing to one shopping list, so that I do not buy everything in the recipe again.
18. As a shopper, I want to add a free-text item without creating a recipe, so that I can remember another supply while I am thinking of it.
19. As a shopper without reception, I want to open the list and check off purchases offline, so that the list is usable in the aisle.
20. As a shopper, I want an optional reminder for my chosen shopping time, so that I can remember the list without giving the app my location.
21. As a returning user, I want routines, recipes, history, and shopping checkmarks to persist on this phone, so that closing the app does not lose my work.

**Use guidance only when available**

22. As a beginner, I want to see “Start from a reviewed routine” only when an approved starter exists, so that the app does not lead me to an empty or unreviewed library.
23. As a beginner choosing guidance for dry feel, I want only the relevant suitability questions and a clear outcome when nothing fits, so that I am not steered toward an unsuitable preparation or blocked from making my own routine.
24. As a reader of a reviewed recipe, I want its traditional use distinguished from evidence in humans, so that I understand what is and is not supported for this preparation.
25. As a user of a reviewed recipe, I want to add a note without altering the original, so that my comments are not mistaken for reviewed instructions.
26. As a user adapting a reviewed recipe, I want changed ingredients, amounts, or instructions saved as a clearly marked personal recipe, so that I never mistake my adaptation for one Tvacha endorses.

## Implementation Decisions

- **Device boundary:** Keep planner data and reminders on the phone. No planner operation depends on a service, login, skin analysis, or external API. Personal recipes and notes are private; do not send their contents to telemetry. Do not promise backup or recovery.
- **Routine builder:** A routine is a reusable, strictly linear sequence of steps, built as a graph from a Start node (the routine's name and schedule), not a branching workflow. A step is shared by its unique name (ignoring case and surrounding spaces): its note, recipe and timer are the same in every routine that uses it, and a routine-specific variation is a template copy under a new name (ADR 0002). Removing a step from a routine keeps it for other routines; a step no routine uses is discarded. Every change saves immediately. A routine without steps is not shown on Today and has no reminder. Routine names are unique.
- **Timer:** A step's optional timer is a number of reps of on-time and rest-time; the last rep has no rest. It runs in the app on the real clock while following the routine, so it is correct after the app returns from the background, and gives a haptic at each change. It does not notify, keep the screen awake, or mark the step done. An ingredient is individually selectable; instructions and notes remain free text. Quantities are descriptive, not a basis for automatic conversions or shopping totals.
- **History:** Distinguish the reusable routine from a dated occurrence. Completing or skipping changes only that occurrence. A completed occurrence must remain readable as followed even after a recipe edit or step reorder. The storage mechanism is not prescribed.
- **Today and reminders:** Keep the schedule independent of notification permission. Request permission when the user enables a reminder, not on first launch. Use the phone’s local notifications. Updating or disabling a reminder replaces or cancels the old one; tapping a routine reminder opens that routine. Skipping one occurrence does not disable recurrence.
- **Shopping:** Selected ingredients and manually added items go on the same persistent list. Checking off a purchase does not modify the recipe. A shopping reminder uses a chosen time, not the user’s location.
- **Reviewed content is conditional:** Launch may have none. Offer a starter for self-reported dry feel only after verifying the sources for the specific preparation and obtaining qualified safety sign-off. Show relevant suitability exclusions and stop instructions. If no starter fits or the user reports concerning symptoms, offer no preparation; direct medical concerns to professional care. Personal planning remains available. A reviewed original is not editable in place: changing the preparation makes a personal copy without the review label. A personal note is not part of the approved instructions.

## Testing Decisions

**Primary test seam: the installed planner as used on a phone.** Test the routine builder, Today, history, shopping list, and conditional guidance together through the UI; do not assert table layouts, component state, or scheduler call counts. Test the routine builder, Today, history, shopping list, and conditional guidance together through the UI; do not assert table layouts, component state, or scheduler call counts.

| Acceptance scenario | Observable result |
|---|---|
| Fresh install offline; no reviewed content; notifications declined | Personal creation is available immediately. No empty starter, camera prompt, or account wall. A scheduled routine appears in Today. |
| Create a personal recipe, reuse it in two routines, complete one, then edit the recipe and reorder steps | Future uses show the edit. The completed occurrence still shows the original preparation and order. |
| Reuse a step in a second routine by name, edit it, then make a template copy under a new name and edit that | Both routines show the first edit and the edit screen lists both. The copy changes only where it is used. A taken name is refused. |
| Follow a step with a timer of 2 reps, then background the app mid-rep | Phases run on, rest, on, then done, with no final rest. On return the timer shows the phase the clock has reached. |
| Delete a routine with a reminder and a completed occurrence | The routine and its reminder are gone; the occurrence remains in History. |
| Schedule, tap a reminder, skip today, then reschedule or disable | The prompt opens the correct routine. The next scheduled day still exists after skipping. The obsolete reminder does not fire after rescheduling or disabling. |
| Select one of two ingredients, add a manual item, set a timed shopping reminder, and check an item off offline | Only the selected ingredient and manual item appear. The reminder is available without location access. After relaunch, the checkmark persists and the recipe is unchanged. |
| Supply an approved starter fixture, then try an excluded profile, an eligible profile, a note, and an ingredient substitution | Exclusion yields no recommendation. An eligible user sees the evidence and safety information. A note leaves the reviewed recipe intact; the substitution creates an unreviewed personal copy. |

**Seam assumptions:** The test device can reset app data, launch offline, vary notification permission, set the device clock or schedule a near-future reminder, and load builds with and without a reviewed-content fixture. No public test-only API is required. Where a simulator cannot demonstrate notification delivery, verify on a supported physical phone with the app closed, including tapping the notification. This is release QA, not a skin or remedy experiment.

## Out of Scope

Skin analysis, before/after verdicts, diagnoses, treatment or efficacy claims, generated recipes, dosha quizzes, and recruiting people to validate an image engine. Also excluded: branching flowcharts, per-step alarms or timer notifications, location-triggered shopping, inventory estimates, public recipe sharing, accounts, and cloud sync. A private photo journal is a possible follow-up, not part of the launch acceptance test; if added, it is a dated visual record for the user to interpret, not a skin assessment.

## Further Notes

1. **Build the planner first:** recipe creation and reuse → ordered routines and Today → reminders and occurrence history → shopping. Verify the complete offline journey before release.
2. **Review content in parallel:** source verification and safety sign-off can proceed independently of app development. An unapproved starter is omitted, never substituted with an unreviewed recommendation.
3. **Keep recovery explicit:** export and restore are not committed launch features. Without a recovery mechanism, a lost phone or cleared app data can mean lost family recipes. Disclose that limitation before users entrust irreplaceable notes to the planner; prioritize recovery ahead of the optional photo journal.
