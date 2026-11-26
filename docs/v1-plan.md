# Tvacha v1 planning brief

## Agreed scope

- A skincare routine planner for English-speaking adults in the Netherlands, including beginners. Users can create routines with reminders, Ayurvedic recipes and personal notes, and keep a shopping list of ingredients. No skin analysis.
- The first concern for app-provided guidance is self-reported dry feel. The planner itself is not limited to that concern.
- Show the routine before asking for a photo, an account or reminder permission. The private photo journal is optional and does not interpret results.
- Explain the traditional source separately from evidence in humans. No dosha quiz. App-recommended preparations come only from published knowledge-base entries; expert sign-off is not required in beta (see [ADR 0004](adr/0004-no-expert-sign-off-for-beta.md)).

## Planner behavior

- The planner can launch with “Create my routine” alone, without skin questions. Show “Start from a reviewed routine” only when an approved starter is available; ask only relevant suitability questions on that path. If nothing fits, the personal planner remains available.
- The planner works offline on one phone without an account. No cross-device sync is required. User-controlled export and recovery are a separate scope decision.
- A personal recipe can be reused across routines. Edits apply to future uses everywhere; completed routine history retains the version followed at the time.
- A routine is an ordered sequence of reorderable step cards, not a branching flowchart. Each step can carry a recipe and personal notes.
- Personal recipes stay private. A note leaves the reviewed original intact; changing ingredients, amounts or instructions creates a personal copy without the reviewed label.
- Each routine can have one recurring notification on selected days at a chosen time. Tapping opens the routine; skipping today does not change future reminders. No per-step alarms.
- Add selected ingredients or manual items to one offline shopping list and check them off. Shopping reminders are optional and time-based, not location-triggered.

## Delivery order

1. Create a routine, arrange its steps, attach a personal recipe and notes, and follow it from Today.
2. Schedule reminders and record completed or skipped occurrences without altering the reusable routine.
3. Send selected ingredients to a shopping list, check them off, and optionally set a shopping reminder.
The planner is ready for release when someone can complete steps 1–3 offline without an account, a photo, or a reviewed starter. Add reviewed starter content for dry feel when approved. Source verification and expert review can run alongside planner work. The optional visual journal does not block launch.
