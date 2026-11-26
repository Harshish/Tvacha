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

**Tvacha recipe**:
A published recipe from the knowledge base, with its skin goal, evidence grade and exclusions. A changed copy is no longer a Tvacha recipe.
_Avoid_: Reviewed recipe, remedy

**Personal recipe**:
A private preparation recorded by the user, including a modified copy of a Tvacha recipe. It carries no endorsement from Tvacha.

**Photo journal**:
A private, dated visual record a person can look back on. A side-by-side view is for the person to interpret, not an assessment of change.
_Avoid_: Skin scan, progress score

### Knowledge base

**Knowledge base**:
Tvacha's private, curated collection of ingredients, recipes and starter routines, each with its sources and entry status. It is the only source of anything Tvacha recommends.
_Avoid_: Knowledge graph, remedy database

**Ingredient**:
One substance in one form, such as turmeric as a dried powder, with one canonical English name and one house-style photo. The same substance in another form is a different ingredient.
_Avoid_: Item, product

**Substance**:
What an ingredient is made of, whatever its form: a plant, animal product or mineral, such as turmeric (Curcuma longa) or honey. Turmeric powder and fresh turmeric root are two ingredients of one substance.
_Avoid_: Herb, dravya, botanical, raw material

**Alias**:
Another name for an ingredient or skin goal, from another language or common search words, that leads to the same entry. "Haldi" and "kurkuma" are aliases of turmeric; "detan" is an alias of sun-tan fading.

**Skin goal**:
A change in how skin looks or feels that a person wants, such as less dry feel or a more even tone after sun. It never names a medical condition, and never fairness, whitening or lightening.
_Avoid_: Concern, condition, problem, tag

**Starter routine**:
A published, ordered list of steps that a person copies into their own routine, which they then own. It is checked as a whole sequence, including steps without a recipe. It has no days, time or history of its own.
_Avoid_: Template, Ayurvedic routine, reviewed routine

**Entry status**:
Where a knowledge-base entry stands: Draft, Checked (sources confirmed and the entry checklist passed), Published or Retired. Only Published entries reach people.

**Recommendation**:
Tvacha's pick of published recipes or starter routines that fit a person's answers, with an explanation of why. It never contains a new or modified preparation.
_Avoid_: Prescription, suggestion, AI recipe

**Evidence grade**:
The strength of human evidence behind a recipe for its skin goal: Traditional use, Early research or Clinical evidence. It belongs to the whole preparation, not to its ingredients.
_Avoid_: Rating, score, proven

**Source**:
A citable work that a knowledge-base entry relies on, such as a classical text at a named chapter, or a study.
_Avoid_: Reference, link

**Exclusion**:
A reason a person must not use an entry, such as a nut allergy or pregnancy. A recipe carries the exclusions of all its ingredients plus its own.
_Avoid_: Contraindication, warning

**Caution**:
Something to know before making or using an entry, such as turmeric staining skin. Unlike an exclusion, it rules no one out. A recipe carries the cautions of all its ingredients plus its own.
_Avoid_: Warning, tip

**Advised against**:
An ingredient Tvacha recommends not putting on the face, recorded with the reason. Personal recipes may still use it, with a warning.
_Avoid_: Banned, unsafe

**Patch test**:
A shared, published step done before the first use of any recipe the person has not used before.

**Skin feel**:
How a person describes their skin: dry, oily, combination or sensitive. It is self-reported, never measured.
_Avoid_: Skin type, dosha

**Pantry**:
The ingredients a person already has at home.
_Avoid_: Inventory, stock

**Outcome check-in**:
A one-question self-report after about six uses of a recipe: Helped, No change or Skin reacted. It is the person's own view, not an assessment.
_Avoid_: Rating, review, result

**Flag**:
A person's report that a published entry caused a reaction or is wrong. A reaction flag pauses the entry from new recommendations until the developer looks at it.
_Avoid_: Complaint, report, review
