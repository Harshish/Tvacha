# Tvacha knowledge base

The curated ingredients, recipes, steps and starter routines that Tvacha recommends from (see [GLOSSARY.md](../GLOSSARY.md), ADRs [0003](../docs/adr/0003-recommendations-select-published-entries.md) and [0004](../docs/adr/0004-no-expert-sign-off-for-beta.md)). It is a SQLite database, kept in git as text so every change can be reviewed.

| File | In git | What it is |
| --- | --- | --- |
| `migrations/NNNN_*.sql` | yes | The schema, one numbered change per file |
| `data.sql` | yes | Every row, as a stable, readable dump |
| `photos/ingredients/`, `photos/recipes/` | yes | House-style photos the entries point to |
| `knowledge.db` | no | Your working copy, rebuilt from the two above |

Needs Node 24 or later.

```sh
npm install
npm run build              # knowledge.db from migrations + data.sql
# edit knowledge.db with sqlite3, DB Browser for SQLite or TablePlus
npm run check              # entry checklist on Checked and Published entries
npm run dump               # knowledge.db → data.sql; review with git diff, then commit
npm run lookup -- haldi    # find an ingredient or skin goal by name or alias
npm run kb -- exclusions besan-pack
npm test && npm run typecheck
```

`build` refuses to overwrite an existing `knowledge.db` (it may hold edits you haven't dumped yet) unless you pass `-- --force`. To change the schema, add the next numbered migration and run `npm run migrate`, then `npm run dump`.

## Working an entry

1. **Draft**: collect freely. Drafts can be incomplete, and nothing checks them.
2. **Checked**: sources confirmed, and `npm run check` passes.
3. **Published**: also has its photo. Only published entries reach people.
4. **Retired**: withdrawn. Published entries cannot rely on it.

A published entry can only rely on published entries. When you change a published recipe, bump its `version`.

## What the checklist enforces

- **Ingredients**: form, grade (food or single-ingredient cosmetic), at least one shop, a price range. An Advised-against ingredient needs only its reason.
- **Recipes**: instructions, leave-on time, weekly limit, time of day, a skin goal with evidence grade, a skin feel, ingredients, and a source with the claim it supports. A grade above Traditional use needs a study. No Advised-against ingredients.
- **Steps**: a recipe step takes its timer from the recipe's leave-on time.
- **Starter routines**: steps only from free recipes that fit the routine's skin goal, skin feel and time of day. No Patch test step, because the app adds it before new recipes. The Patch test step must be published first.
- **Words** in anything people see: never safe, proven, expert reviewed, dermatologist approved, cure, treat or heal; no medical conditions (acne, eczema, rosacea…); no fairness, whitening or lightening.

The checklist cannot judge content. It does not check that exclusions are complete, that sources say what is claimed, or that ingredient rules beyond grade are kept (no citrus, essential oils, burning spices or baking soda: record those as Advised against).

Every recipe is made fresh for a single use, and leftovers are thrown away, so there is no shelf-life field.
