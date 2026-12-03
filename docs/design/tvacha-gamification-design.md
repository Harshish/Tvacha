---
title: "Tvacha — Peacock Journey: Gamification Design Specification"
status: "Proposed for v1; reward tuning and implementation details require product approval"
version: "0.1"
last_updated: "2026-12-02"
audience: "Product, UI/UX, React Native engineers and coding agents"
---

# Tvacha — Peacock Journey

## 1. Purpose and instructions for the coding agent

Design a gentle, collectible progression system for Tvacha, a routine-first Ayurvedic skincare companion. Completing planned self-care earns **Prana**, a fictional energy/experience-point currency. Accumulated Prana unlocks the peacock mascot's plumage and evolution stages. A consistent rhythm earns bonuses, but breaks never take away earned rewards.

**Product promise:** Care, not perfection. Your peacock grows because you make time for care, not because your skin looks better.

This document is a proposed feature specification, not a description of existing code. The concepts and initial reward table come from the prior gamification design discussion. The exact counting semantics, state model, implementation order and edge-case policies below are proposed defaults to make that concept implementable. Treat `MUST` as a requirement for this proposed feature and `SHOULD` as a preferred approach. Existing repository decisions take precedence if they conflict; surface conflicts rather than silently changing core behavior.

Before implementing:

1. Inspect the repository, ADRs, existing navigation, routine/occurrence model, authentication, persistence, theme tokens, accessibility conventions and test tooling.
2. Reuse existing domain entities and design components. Do not introduce a new backend, animation library or state-management framework merely for this feature.
3. Implement the reward engine as deterministic, testable domain logic before building the full visual journey.
4. Keep gamification optional and subordinate to routine creation and completion. Do not redesign unrelated screens or require a new onboarding flow.
5. Report migrations, assumptions, changed files, tests and unresolved decisions. Do not claim the feature is production-ready without testing on supported iOS and Android devices.

## 2. Context and constraints from existing ADRs

Read these alongside this specification:

| Source | Constraint on gamification |
|---|---|
| `0001-routine-first-v1.md` | The product is a routine guide for English-speaking adults in the Netherlands interested in Ayurvedic skincare. The private journal is for personal photo comparison, not skin measurement or routine-attributed improvement. |
| `0002-steps-shared-by-unique-name.md` | Step definitions are shared by normalized unique name. Occurrences retain snapshots of steps as followed. Rewards attach to occurrences, not mutable step definitions or names. Shared edits must not rewrite earned history. |
| `0003-recommendations-select-published-entries.md` | Fixed exclusion rules filter entries before the LLM ranks published recipes and starter routines. Gamification must never alter eligibility, generate/adapt preparations or unlock restricted recommendations. |
| `0004-no-expert-sign-off-for-beta.md` | Supersedes ADR 0001's expert sign-off rule. Preserve evidence grades, warnings, exclusions and reporting. Never present entries as expert reviewed, dermatologist approved or safe. |

### Non-goals

- No skin, beauty, complexion, health or Ayurvedic vitality score.
- No rewards for uploading photos, changing appearance, selecting ingredients, buying products, increasing recipe quantities, extending timers or doing extra skincare.
- No leaderboards, competitive comparisons, paid streak repair, energy depletion, hunger, illness or guilt-inducing mascot states.
- No medical claims, diagnostic recommendations or substitution for the knowledge-base publication process.
- No requirement to spend Prana, maintain a daily login or finish a streak to use the app.
- No real-money economy, trading, loot boxes or complex pet simulation in v1.

## 3. Mechanics and information architecture

| Metric | User-facing meaning | Type | v1 scope |
|---|---|---|---|
| Prana | Energy collected through care; fictional game points | Cumulative integer XP | P0 |
| Care days | Distinct dates on which at least one eligible planned ritual was completed | Lifetime count | P0 |
| Harmony | How closely you followed your plan in the current week | Percentage plus completed/planned counts | P0 |
| Care rhythm (streak) | Consecutive eligible planned care days with at least one completion | Current and best streak | P1 |
| Plumage | Permanent feathers and visual evolution unlocked by progress | Derived stage + unlocks | Basic P0, richer art P1 |
| Bloom | Collectible achievement feathers | Permanent milestones | P1 |
| Vidya | Educational discoveries | Distinct completed lessons | P2, only if lessons exist |

Prana draws its name from an Ayurvedic concept of vital energy, and Vidya from knowledge. Here they are cultural inspiration for game mechanics, not scientific measurements or assessments of the user's wellbeing. Include an accessible explanation on the first encounter and in the Journey info sheet.

### Core loop

```mermaid
flowchart LR
  A[Follow planned ritual] --> B[Record completion]
  B --> C[Earn Prana once]
  C --> D[Unlock feather or stage]
  D --> E[Celebrate gently]
  E --> F[Return to daily plan]
```

The home screen always prioritizes the next planned ritual. The Journey screen is an optional destination for progress, not the primary dashboard.

## 4. Reward rules (proposed policy v1)

### 4.1 Points

| Event | Award | Limit |
|---|---:|---|
| Complete an eligible planned routine (morning, evening or other) | +10 | First two distinct eligible occurrences per care date |
| Complete all eligible planned routines for the date | +5 | Once per care date; at least one actual completion required |
| Reach 3 consecutive eligible planned care days | +15 | Once in the account's lifetime |
| Reach 7 consecutive eligible planned care days | +30 | Once in the account's lifetime |
| Reach 30 consecutive eligible planned care days | +100 | Once in the account's lifetime |
| Complete a lesson (future P2) | +5 | Once per stable lesson ID; defer until real lesson functionality exists |

**Maximum routine-related base reward: 25 Prana per care date**, excluding one-time milestone awards. A one-routine day can earn 15; a day with two or more planned routines can earn 25 if the full plan is completed. Three or more routines never earn extra per-routine Prana. These are starting values, not a clinically recommended frequency or validated retention model.

- A rewardable completion is a valid, user-confirmed terminal completion of a distinct planned occurrence. Merely opening a timer, tapping a step, logging in, editing a routine or starting a ritual is not a completion.
- Follow the existing routine-completion semantics; do not make a timer mandatory to earn points or require a user to continue an uncomfortable step. Skipping individual steps should not be penalized if the existing routine domain permits completion. A wholly abandoned routine is not a completion.
- Replaying or duplicating a finished occurrence must not award more points. Ad hoc runs that were not in the eligible plan are recordable but unrewarded in policy v1.
- Earned points, feathers, and stages do not expire, reset at midnight, or get consumed. No balance can become negative.
- A single completion may cross multiple thresholds; record all earned unlocks, show one grouped celebration, and never require additional user actions to claim them.

### 4.2 Definitions and day boundaries

**Care date:** local calendar date associated with the planned occurrence, not the UTC date of synchronization. The initial timezone can use the device's IANA timezone (e.g. `Europe/Amsterdam`); persist it with the relevant occurrence/day. A timezone change applies to future plans, not historical rewards. Use calendar arithmetic that handles daylight saving changes; do not divide elapsed seconds by 86,400 to count days.

**Eligible planned occurrence:** a stable scheduled occurrence included in the care date's plan, not an arbitrary duplicate or a newly backdated routine. Reuse the routine engine's existing scheduling and rescheduling behavior. Freeze the reward plan by the start of the first planned occurrence or when the first ritual is started, whichever comes first. New same-day routines remain usable but should not add reward eligibility after freezing. A day without a plan may accept a new plan before its first scheduled start; avoid creating retroactive plans for finalized dates.

**Plan changes:** allow editing and stopping routines without friction. Reward bookkeeping uses the original eligibility snapshot. Planned rest is neutral; explicit pause/cancellation for personal choice or discomfort may excuse unfinished occurrences, but cannot itself award Prana, trigger a full-day bonus, or increase streak counts. Preserve ordinary history and respect any existing rescheduling semantics. The app must not pressure users to continue for points.

**Care day:** a care date on which at least one eligible occurrence was completed. Count at most once regardless of how many routines are completed. Lifetime care days never reset when a streak ends.

**Finalized day:** a date whose local day has ended, subject to synchronization/reconciliation of legitimate delayed events. The current day is pending until it earns a completion or closes. Never show today's streak as broken while the user still has time to complete a plan.

**Full-plan bonus:** evaluate at the first time all frozen eligible occurrences have been completed. If the original eligible plan includes an excused or abandoned occurrence, no full-plan bonus for that date. A later plan cancellation cannot convert a partial day into a bonus. Already granted legitimate bonus remains earned.

### 4.3 Care rhythm (streak)

A rhythm is a sequence of successful eligible planned care days, not necessarily consecutive calendar days. Walk dates in order:

| Day state | Streak behavior |
|---|---|
| At least one eligible completion | Increment once |
| Scheduled day ends without completion, at least one unexcused occurrence remains | Reset current rhythm to zero |
| No planned occurrences / scheduled rest | Preserve rhythm, do not increment |
| All planned occurrences explicitly excused before completion | Preserve rhythm, do not increment |
| Current incomplete day | Pending; preserve prior rhythm until finalized |

Keep the best rhythm and lifetime milestone grants independently of the current rhythm. Crossing a threshold awards it only once, even if a future streak reaches it again. A missed day must not remove Prana or feathers.

For delayed offline events, rebuild derived rhythm chronologically using valid occurrence timestamps and the recorded care dates. Grant any newly eligible one-time threshold event using its unique key. Do not re-grant awards already in the ledger. Ordinary schedule edits must never retroactively remove earned rewards.

### 4.4 Harmony (weekly consistency)

Use the **current local calendar week (Monday–Sunday)**, displayed as "This week". Count eligible occurrences due through now (or already completed). Exclude future incomplete occurrences, planned rest and explicitly excused occurrences. Include past unexcused missed occurrences in the denominator.

```text
numerator   = distinct eligible completed occurrences in this week
denominator = distinct eligible occurrences due through now or completed,
               excluding excused unfinished occurrences
Harmony      = round(100 * numerator / denominator)
```

If denominator = 0, return `null` and display "Your rhythm starts here" / "Nothing due yet", not 0% or 100%. Display the underlying count (e.g. `6 of 7 planned rituals`) beside the percentage. Harmony is schedule adherence, **not health or a grade of the person**. Never award additional Prana for achieving a percentage or penalize a low result. The weekly score may naturally change as occurrences become due or are excused; lifetime rewards remain unchanged.

### 4.5 Reference calculations

Assume two eligible planned routines per successful care day, all completed, no lessons, no previous milestone awards, no missed eligible days.

| Care days in rhythm | Base Prana | Milestone Prana | Total Prana | Stage |
|---:|---:|---:|---:|---|
| 1 | 25 | 0 | 25 | Awakening |
| 3 | 75 | 15 | 90 | Awakening |
| 7 | 175 | 45 | 220 | Nurturing |
| 10 | 250 | 45 | 295 | Blooming |
| 30 | 750 | 145 | 895 | Radiance |
| 100 | 2500 | 145 | 2645 | Heritage |

The earlier mock dashboard used illustrative numbers that did not match the proposed threshold table. This specification uses the table below as the single source of truth.

## 5. Peacock evolution and collectible feathers

### 5.1 Permanent stage thresholds

| Level | Stage ID | Display name | Min. lifetime Prana | Art direction |
|---:|---|---|---:|---|
| 1 | `awakening` | Awakening | 0 | Small relaxed peacock, compact tail |
| 2 | `nurturing` | Nurturing | 100 | First fuller feathers, subtle gold |
| 3 | `blooming` | Blooming | 250 | Expanded tail, sage and indigo |
| 4 | `radiance` | Radiance | 500 | Full fan, refined gold accents |
| 5 | `serenity` | Serenity | 1000 | Celestial details, moonlit variants |
| 6 | `heritage` | Heritage | 2500 | Elegant Indian-inspired ornamental patterns |

Resolve level as the highest threshold not exceeding lifetime Prana. The next-stage indicator uses progress within the current interval, not progress from zero:

```text
fraction = clamp((prana - currentThreshold) /
                 (nextThreshold - currentThreshold), 0, 1)
remaining = nextThreshold - prana
```

At Heritage, show the completed stage, lifetime progress and collection, not an imaginary next target. Avoid implying that later stages indicate superior skin. Keep the mascot happy and visually intact at all stages; growth means more ornamental detail, not recovery from neglect.

**P0 simplification:** use one consistent peacock silhouette with incremental decorative tail layers rather than six distinct illustrations. Award one permanent stage-feather collectible for each threshold above zero. The first-ritual feather (if Bloom is enabled) is separate. Art can be upgraded without changing mechanics or historical unlock IDs.

### 5.2 Bloom achievements (P1; Vidya-dependent badge P2)

| Stable ID | Display name | Unlock condition | Feather palette |
|---|---|---|---|
| `first_ritual` | First Ritual | First eligible completed occurrence | Indigo / pale blue |
| `golden_dawn` | Golden Dawn | 7 distinct care dates with a completed morning occurrence | Honey gold |
| `moonlit_care` | Moonlit Care | 7 distinct care dates with a completed evening occurrence | Lavender |
| `rooted` | Rooted | 30 lifetime care days | Botanical sage |
| `fresh_start` | Fresh Start | First eligible completion after at least one finalized missed planned care day | Teal |
| `the_seeker` | The Seeker | 10 distinct completed lessons | Soft clay |

Morning/evening classification comes from existing routine metadata at the time of the occurrence, not localized names or arbitrary text matching. If metadata is absent, defer those achievements until the product has a reliable classification. Each badge is granted once and carries no extra Prana in policy v1. A neutral welcome-back message may appear without awarding a badge. Do not motivate users to deliberately skip a day to collect rewards.

Locked feathers should appear as tasteful outlines with an accessible text description, not greyed-out punishment or a countdown. Do not obscure basic functionality behind rewards. Future cosmetic unlocks may include alternate mascot ornamentation, journal covers or app icons, subject to platform feasibility.

## 6. UI/UX specification

### 6.1 Navigation and surfaces

Keep the existing Today / Routines / Discover / Journal navigation (or map to the actual repo's equivalent). Do not add a fifth bottom tab just for gamification in v1. Link Journey from a small Prana indicator or peacock progress card on Today and from the profile if present.

| Surface | Required behavior |
|---|---|
| Today | Next ritual remains the dominant CTA. Small Prana total and a compact progress card; optionally show current care rhythm. Tapping the card opens Journey. |
| Guided ritual | No reward prompts mid-step, no streak pressure, no distracting mascot animation during timed skincare. Keep stop/skip controls visible. |
| Completion | Confirm ritual saved immediately. Show reward delta, updated Prana and one warm message. Show earned feather/stage if applicable; dismissible, never a mandatory modal chain. |
| Journey | Mascot hero, stage name, next-stage progress, Prana, care days, Harmony, optional rhythm and weekly calendar. Collection entry. |
| Collection | Earned and locked feather cards with descriptive requirements; detail sheet for name and unlock date. |
| Settings | Optional reduced celebrations / hide gamification display; respect system reduce-motion and haptics preferences. |

### 6.2 Journey layout (mobile wireframe)

```text
┌─────────────────────────────────────┐
│ ‹  Your journey                 ⓘ   │
│                                     │
│ Look how you've grown.              │
│ Small moments become meaningful.    │
│ ┌─────────────────────────────────┐ │
│ │        [PEACOCK ART]            │ │
│ │           Nurturing             │ │
│ │    ━━━━━━━━━━━━────────────     │ │
│ │    30 Prana to Blooming         │ │
│ └─────────────────────────────────┘ │
│ ┌───────────────┐ ┌───────────────┐ │
│ │ Prana     220 │ │ Care days   7 │ │
│ │ Energy earned │ │ Days of care  │ │
│ └───────────────┘ └───────────────┘ │
│ ┌───────────────┐ ┌───────────────┐ │
│ │ Harmony   86% │ │ Rhythm      7 │ │
│ │ 6 of 7 rituals│ │ Planned days  │ │
│ └───────────────┘ └───────────────┘ │
│ This week                           │
│ M    T    W    T    F    S    S      │
│ ✓    ✓    ·    ✓    ◐    ·    ·      │
│ Rest is part of the journey, too.   │
│                                     │
│ [ Explore your feather collection ] │
└─────────────────────────────────────┘
```

Example values are illustrative (weekly 6/7 occurrences and lifetime 7 care dates can coexist). Render the actual derived counts, not mock data. Before P1 ships, omit the rhythm tile and collection CTA if unavailable instead of displaying fake progress. Arrange metrics responsively for larger type sizes.

Weekly calendar day states: completed plan, partial plan, planned rest, missed, pending, and neutral/excused. A day with at least one completion counts toward care days even if the full plan is partial. Use icons/text in addition to color; screen-reader labels describe the date and state.

### 6.3 Brand tokens

Use existing tokens where possible. These values reflect the earlier Tvacha light/dark design proposals; they are not a new theme mandate.

| Semantic role | Daylight | Midnight Peacock |
|---|---|---|
| Canvas | `#FBF9F6` | `#111B2E` |
| Elevated surface | `#FFFFFF` | `#1C2940` |
| Primary action / brand ink | `#234386` | `#A4BAE3` |
| On-primary text | `#FFFFFF` | `#111B2E` |
| Reward accent | `#FFC400` | `#E8BE68` |
| Main text | `#234386` | `#F6F0E7` |
| Secondary text | `#536477` | `#AAB6CE` |
| Botanical panel | `#DEE5D4` | `#203B40` |
| Evening panel | `#E3DEF2` | `#302D49` |
| Warm panel | `#F5DFD5` | `#302E2B` |

Typography proposal: Fraunces for occasional expressive headings; Plus Jakarta Sans for interface text. Retain the actual project typography if already implemented. Use an 8/4 dp spacing grid, 16–22 dp rounded cards, approximately 48 dp minimum interactive touch areas, scalable typography, and clear semantic labels. Honey gold is decorative on light cream, not small standalone text. Verify WCAG contrast (4.5:1 for normal text, 3:1 for large text and relevant UI boundaries) on final foreground/background pairs. Never rely on color alone. Follow system theme by default when supported.

Mascot art: flat vector indigo peacock with graceful, rounded shapes, warm gold crest and consistent silhouette; ornamentation expands with progression. Keep a distinct minimalist logo for the app icon; do not replace the app icon each time the mascot levels up. Reuse the established art and semantic tokens; golden-ratio-inspired visual proportions are a brand direction, not a requirement to force every layout into a mathematical ratio.

### 6.4 Motion and copy

Proposed motion durations: 150–250 ms for checkmarks, 300–500 ms for progress transitions, 600–1000 ms for a feather reveal. Use a single lightweight, interruptible celebration for multiple unlocks. Respect native Reduce Motion; render the final state immediately or use a short opacity transition. Haptics are optional, never essential for feedback. Do not block routine completion while animation runs.

| Situation | Suggested copy |
|---|---|
| First reward | "A little care goes a long way. +10 Prana" |
| Routine completed | "A moment for you. Nicely done." |
| New feather | "Look what we've grown together!" |
| Stage unlocked | "Your peacock is blooming." |
| Planned rest | "Rest is a ritual, too." |
| Missed day | "I'm here whenever you're ready." |
| Returned after a break | "It's lovely to see you again." |
| Safety stop / discomfort | "Taking a break is okay. Your wellbeing comes first." |
| No scheduled care | "Make time for you, whenever you're ready." |
| Prana info | "Prana is a playful measure of care moments, not your actual energy or skin health." |

Avoid “Don't lose your streak”, “Your peacock needs you”, “Fix your skin”, and “Your skin improved X%”. No warning colors for a missed streak. Don't send urgency notifications about rewards; existing opt-in routine reminders are sufficient.

## 7. Engineering design (logical, framework-neutral)

### 7.1 Domain boundaries and persistence

The routine engine remains the source of truth for schedule, occurrence identity and completion. Gamification consumes confirmed occurrence events. It must not own routine scheduling, recipe content, eligibility rules or journal photos. The following is a logical schema, not a mandate to create all these tables if existing entities cover them.

| Entity | Important fields / constraints |
|---|---|
| Existing `RoutineOccurrence` | `id`, `userId`, scheduled start, status, completed timestamp, immutable followed-step snapshot, care date and zone or equivalent |
| `RewardPlanDay` (if needed) | `userId`, `careDate`, `timeZone`, `frozenAt`, planned occurrence IDs, explicit excuse state; unique user/date |
| `RewardEvent` | `id`, `userId`, `kind`, positive integer `points`, `careDate`, `sourceId`, `idempotencyKey`, `policyVersion`, `createdAt`; unique `(userId,idempotencyKey)` |
| `FeatherUnlock` | `userId`, `unlockId`, `earnedAt`, `sourceId`, `policyVersion`; unique user/unlock ID |
| `ProgressSummary` (optional read model) | Lifetime Prana, care days, stage, current/best rhythm, weekly counts, last updated; rebuildable from source events |

Use existing authenticated user identity or the existing local profile ID. For cloud-backed data, enforce ownership on every read/write and derive points on the trusted side. For local-only architecture, use transactional local persistence and the same deterministic domain rules. Do not design a new cloud system unless required by the existing app. Keep event history versioned; policy changes apply prospectively rather than silently recalculating earned points with new reward values.

Sample event keys (illustrative, scoped by user):

```text
routine_completed:<occurrenceId>
full_plan:<YYYY-MM-DD>
rhythm_milestone:3
rhythm_milestone:7
rhythm_milestone:30
lesson_completed:<lessonId>
```

An occurrence can produce only one base reward. Daily cap must be checked atomically (unique occurrence keys alone do not prevent concurrent over-awards). Use stable per-day slots or transactional locking/serialization appropriate to the existing store. Store occurrence eligibility and completion facts independently of whether it earned points; the third completion still counts for Harmony.

### 7.2 Suggested TypeScript contracts

These are example interfaces to adapt, not a prescribed module structure.

```ts
type CareDate = string; // validated local YYYY-MM-DD

type RewardKind =
  | 'routine_completed'
  | 'full_plan'
  | 'rhythm_milestone'
  | 'lesson_completed';

type StageId =
  | 'awakening' | 'nurturing' | 'blooming'
  | 'radiance' | 'serenity' | 'heritage';

interface ProgressSnapshot {
  lifetimePrana: number;
  lifetimeCareDays: number;
  stage: StageId;
  nextStage: StageId | null;
  nextStageProgress: number | null; // 0..1, null at max
  pranaToNextStage: number | null;
  currentRhythm: number;
  bestRhythm: number;
  harmony: {
    weekStart: CareDate;
    completed: number;
    due: number;
    percentage: number | null;
  };
  unlockedFeatherIds: string[];
}

interface RewardResult {
  newlyGrantedPoints: number;
  newUnlockIds: string[];
  progress: ProgressSnapshot;
  syncState: 'confirmed' | 'pending';
}
```

Recommended pure functions: `getStage`, `getNextStageProgress`, `deriveCareDayStates`, `calculateHarmony`, `calculateRhythm`, `evaluateUnlocks`, `evaluateRewardCandidates`. Keep policy values in a centralized versioned configuration. The UI consumes snapshots; it must not calculate or persist independent balances.

### 7.3 Completion transaction and offline behavior

1. Validate/authenticate the existing occurrence-completion action. Persist completion and immutable history according to ADR 0002.
2. Resolve care date and frozen plan eligibility. Determine whether the completion qualifies for a base reward under the cap.
3. Within a transaction (or a durable event/outbox workflow if completion and rewards are separate), insert new reward events using unique keys, evaluate the full-plan bonus, recompute streak facts and award newly crossed one-time milestones.
4. Recalculate derived stage and unlocks. Return newly granted rewards and authoritative progress. On duplicate delivery, return no new award and the existing summary.
5. Show the completion immediately. If reward calculation is unavailable, show "Progress will update when you're back online"; never make recording care dependent on the celebration. Retry durable events safely.

If offline support exists, queue using its established mechanism and sync occurrence IDs and captured timestamps. Distinguish pending rewards from confirmed totals; reconcile without duplicate celebrations. Do not award extra points solely from untrusted client totals. Do not introduce an offline synchronization subsystem solely for gamification if the app does not otherwise support it. Late events should be reconciled with valid original occurrence records, not arbitrary manual backdating. Corrections to underlying history should be explicit; ordinary edits never claw back earned rewards. Account deletion follows the existing deletion/export policies for associated progress.

### 7.4 Privacy and analytics

Do not send photo journal content, skin images, free-text notes, recipe selections or health-related preference answers into gamification analytics. Keep instrumentation minimal and respect existing consent/privacy settings. Suggested non-sensitive event names: `journey_opened`, `reward_granted`, `feather_unlocked`, `celebration_dismissed`, `gamification_hidden`. Only include coarse mechanical properties such as reward kind or stage when needed; avoid identifiable content and unnecessary cross-service data. Do not add a new analytics vendor for this feature.

Evaluate success through voluntary routine adherence, return after breaks, optional Journey engagement, and qualitative reports of pressure or confusion. Avoid optimizing for screen time, higher routine frequency, or perfect streaks. Establish a beta baseline before setting targets.

## 8. Acceptance tests

Use deterministic clocks, explicit timezone fixtures and existing test conventions. Test the reward policy independently of animations and network state. The table contains required scenarios, not a full test suite.

| ID | Scenario | Expected |
|---|---|---|
| A01 | First eligible completion on a two-routine day | +10; care days +1; no full-plan bonus yet |
| A02 | Second completion of same day's two-routine plan | +10 and +5 full-plan bonus; day total 25; care days unchanged |
| A03 | Single planned routine completed | +15 total; one care day |
| A04 | Three eligible routines completed | Only first two base rewards; total 25 after all three; Harmony counts all three |
| A05 | Repeated completion request, app restart or concurrent duplicate sync | No duplicate ledger entry, points or unlock celebration |
| A06 | Three different completions arrive concurrently | Daily base cap remains 20, bonus at most 5 |
| A07 | Unscheduled repeat, timer restart or recipe edit | No additional Prana |
| A08 | 3, 7 and 30 eligible successful days, two routines daily | Totals 90, 220, 895 respectively; each milestone once |
| A09 | Rhythm breaks then reaches 7 again | Previously earned 3/7-day bonuses not repeated; feathers and lifetime points intact |
| A10 | Successful day, scheduled rest, successful day | Current rhythm 2; care days 2; rest earns zero |
| A11 | Planned day ends with no completion and no excuse | Rhythm resets; best rhythm, points and stage stay |
| A12 | Today is incomplete but not over | No premature rhythm reset |
| A13 | User stops for discomfort; all remaining occurrences excused | No reward for stopping, no bonus for incomplete original plan, no new care day without completion; no streak break if entire day excused |
| A14 | One completed routine, one excused, one future incomplete | Completed routine counts; excused and not-yet-due occurrences excluded from Harmony; no full-plan bonus |
| A15 | 6 of 7 due unexcused occurrences completed | Harmony 86%; display 6 of 7 |
| A16 | No due eligible occurrences | Harmony null; empty state, no 0% judgment |
| A17 | Cancel unfinished routine after partial completion | Cancellation cannot grant a full-plan bonus |
| A18 | Edit a shared step used in a historical occurrence | Historical occurrence snapshot and rewards unchanged |
| A19 | 99→100, 249→250, 499→500, 999→1000, 2499→2500 Prana | Correct stage and exactly one new stage-feather grant per crossed threshold |
| A20 | Balance 220 at Nurturing | Next threshold 250; 30 remaining; 80% interval progress |
| A21 | At 2500+ Prana | Heritage; no fictional next stage or divide-by-zero |
| A22 | Date crosses midnight, DST transition, or timezone change | Original care date remains stable; no duplicate care day from sync |
| A23 | Offline completion replayed after later date | Valid original date used; reconciled totals/rhythm; one-time awards deduplicated |
| A24 | Reward transaction fails after routine completion saved | Completion remains accessible; pending state and safe retry, no extra application required |
| A25 | User A requests User B's rewards | Denied in cloud-backed architecture |
| A26 | Light/dark, large text, screen reader, reduce motion | Readable labels and progress; no clipping or color-only signals; reduced animation |
| A27 | No rewards / recommendations available, or user hides gamification | Core routine and journal flows remain fully usable; warnings and exclusions unchanged |
| A28 | User uploads or compares journal photos | No gamification event or appearance metric created |
| A29 | Missed plan and subsequent Fresh Start unlock | One welcome-back reward feather at most; no extra Prana; no guilt copy |
| A30 | Data export/deletion or account switch | Progress isolated by account; deleted/exported under existing policy; no stale previous-user display |

## 9. Delivery plan

### P0 — lean launch

- Confirm reward policy and mapping to existing routine occurrence model; implement base Prana, full-plan bonus, lifetime care days and Harmony.
- Persist an idempotent reward ledger, stage calculation and simple stage-feather unlocks; keep tests A01–A07 and applicable edge cases green.
- Add compact Today indicator, routine-completion feedback, basic Journey view with one consistent mascot and progress, and a way to hide reward surfaces.
- Support existing light/dark themes, accessibility and reduced motion. Show real data, empty states and sync/error states.

### P1 — richer progression

- Care rhythm and once-ever 3/7/30-day bonuses, current and best rhythm.
- Collectible Bloom feathers and collection detail sheets.
- Richer mascot progression, grouped unlock animation and welcome-back copy.
- Run all applicable tests, especially retrospective synchronization and rest-day semantics.

### P2 and later

- Vidya only if genuine knowledge/lesson content exists, with one-time lesson rewards. Never reward exposure to unverified preparations.
- Cosmetic customization, seasonal art and optional app-icon variants. No pay-to-maintain streaks or reward-gated safety features.

**Rollout rule:** If the full P1 reward engine is not shipped with P0, explicitly disable streak bonuses in the policy for that release and omit rhythm UI; P0 totals will differ from the full-policy examples. Start prospective streak tracking on activation of P1 by default, rather than inventing past streaks or granting a windfall from old logs. If a historical migration is desired, make it an explicit product decision with a separately tested backfill. Stage thresholds remain stable across phases.

## 10. Open decisions and implementation handoff

The following need confirmation from the product owner or codebase inspection, not assumptions disguised as existing functionality:

- Whether all scheduled routines currently have stable occurrence IDs, day snapshots, due times, timezone data and cancellation/excuse semantics. If not, specify the minimum compatible domain extension first.
- Whether beta should include P1 immediately or launch with only P0. The proposed full economy is not yet validated with beta users; tune from feedback without devaluing earned rewards.
- Whether care-day scheduling should use a fixed home timezone or follow travel; this spec proposes persisted occurrence-local dates and future-only timezone updates.
- Whether past routine history should contribute to progression at feature launch; default is prospective only. Existing care history remains visible elsewhere.
- Whether the repository has morning/evening metadata, educational lesson completion and theme/mascot assets. Defer dependent mechanics if not.
- Whether user settings, offline support and account synchronization are present; integrate with the existing architecture rather than building a parallel one.
- Final illustration assets and exact layout: the prior UI concepts and wireframe are direction, not pixel-perfect acceptance criteria. Confirm contrast and conduct usability testing.

### Definition of done

The feature is complete for its selected phase when reward grants are durable, capped and idempotent; all applicable acceptance tests pass; the routine-first hierarchy and published-content safeguards remain unchanged; users can stop or rest without losing accumulated rewards; both existing mobile platforms render usable accessible states; and a coding agent or engineer can identify the policy config, tests, persistence changes and integration points from the repository documentation.

**Guiding principle:** The peacock is a companion, not a dependent. It celebrates the user's decisions to care for themselves without demanding perfection, more skincare or proof of a change in appearance.
