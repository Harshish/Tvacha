# Tvacha knowledge base

The curated ingredients, recipes, steps and starter routines that Tvacha recommends from (see [GLOSSARY.md](../GLOSSARY.md), ADRs [0003](../docs/adr/0003-recommendations-select-published-entries.md) and [0004](../docs/adr/0004-no-expert-sign-off-for-beta.md)). It runs in a local Postgres in Docker, and is kept in git as text so every change can be reviewed.

| File | In git | What it is |
| --- | --- | --- |
| `migrations/NNNN_*.sql` | yes | The schema, one numbered change per file |
| `data.sql` | yes | Every row, as a stable, readable dump |
| `photos/ingredients/`, `photos/recipes/` | yes | House-style photos the entries point to |
| `docker-compose.yml` | yes | Postgres 17 on `127.0.0.1:5433`, data in the `tvacha-knowledge-pg` volume |
| The `tvacha_knowledge` database | no | Your working copy, rebuilt from migrations and `data.sql` |

Needs Node 24 or later and Docker. Install workspace dependencies from the [repo root](../README.md), then run these commands from `knowledge/`:

```sh
pnpm db:up              # start Postgres (docker compose)
pnpm build              # tvacha_knowledge from migrations + data.sql
# edit with pnpm db:psql, or TablePlus/DBeaver at postgres://tvacha:tvacha@127.0.0.1:5433/tvacha_knowledge
pnpm check              # entry checklist on Checked and Published entries
pnpm dump               # database → data.sql; review with git diff, then commit
pnpm serve              # the app's recipe library, live, at http://<this machine>:8787/library
pnpm lookup haldi       # find an ingredient, skin goal or substance by name or alias
pnpm kb exclusions besan-pack
pnpm test && pnpm typecheck   # tests need Postgres up; each test uses a throwaway database
pnpm db:down            # stop Postgres; the volume keeps your data
```

`build` refuses to replace an existing `tvacha_knowledge` (it may hold edits you haven't dumped yet) unless you run `pnpm build --force`. It rebuilds in one transaction, so a bad `data.sql` leaves your current data untouched, and open psql or TablePlus sessions stay connected. To change the schema, add the next numbered migration and run `pnpm migrate`, then `pnpm dump`. Migrations run in a transaction: one that fails changes nothing.

Set `KNOWLEDGE_ADMIN_URL` (a connection to the server's `postgres` database) or `KNOWLEDGE_DATABASE` to use another server or database name.

## The app's recipe library

The planner reads its recipes straight from the database: `pnpm serve` answers `GET /library` with a fresh query on every request, so an edit shows on the app's next launch. Nothing is exported or committed, and nothing is stored on the phone yet (caching comes later). The server listens on every interface, port 8787 (`KNOWLEDGE_PORT`), so a phone on the same network can reach it.

`GET /library` holds Published recipes only. `GET /library?drafts=1`, which development builds ask for, adds Drafts and Checked recipes that are complete (a skin goal, leave-on time, weekly limit, time of day, and every ingredient a Tvacha ingredient with an amount) and contain nothing hazardous or advised against; the app labels them "Draft · not reviewed" (ADR 0003). Raw harvested recipes stay out until they are complete. Anyone who can reach the port can ask for drafts, so serve only on a network you trust.

## Harvesting from sources

`pnpm harvest` collects raw material from open and official sources into `harvest/data/*.csv` (committed), starting from the hand-curated `harvest/seed/substances.csv`. Every row names its source. Responses are cached in `harvest/.cache/` (not committed), so re-runs are quick and polite; `pnpm harvest --offline` uses the cache only. Set `HARVEST_CONTACT` (an email or URL) to add contact details to the User-Agent, which Wikimedia asks of automated clients.

| Source | What it gives | Licence |
| --- | --- | --- |
| CCRAS, *Ayurvedic Home Remedies* (Govt of India) | Traditional uses of 25 kitchen ingredients; skin uses applied to the skin as recipe candidates | © CCRAS, cited facts |
| Sushruta Samhita, Bhishagratna translation, vol. II (1911) | Classical face and skin passages (Chikitsita 20, 24, 25) and their preparations as recipe candidates | Public domain |
| Wikidata, English Wikipedia | Botanical name, family, names in Hindi, Sanskrit and Dutch, summary | CC0; CC BY-SA 4.0 |
| Wikimedia Commons | Reference photos, free licences only, with author and credit | Per photo |
| PubMed | Human skin or topical studies per substance (leads, not grades) | Free metadata |
| EU CosIng annexes II and III | Prohibitions and restrictions in EU cosmetics | © EU, with acknowledgement |

`pnpm run import` then adds the CSVs to the database in one transaction, and only adds: blank fields of existing substances are filled, never overwritten, and a harvested recipe arrives once, as a Draft, and is never touched again. Review, then `pnpm dump` and commit.

Harvested recipes are raw. Their purpose is the source's own wording (often a condition), ingredients may be known only by substance or by the source's words, amounts are often missing, and classical ones can contain hazardous substances such as mercury, lead or arsenic. The checklist keeps them from being Checked until each ingredient is a Tvacha ingredient with an amount and nothing hazardous remains.

## Working an entry

1. **Draft**: collect freely. Drafts can be incomplete, and nothing checks them.
2. **Checked**: sources confirmed, and `pnpm check` passes.
3. **Published**: also has its photo. Only published entries reach people.
4. **Retired**: withdrawn. Published entries cannot rely on it.

A published entry can only rely on published entries. When you change a published recipe, bump its `version`.

## What the checklist enforces

- **Ingredients**: form, grade (food or single-ingredient cosmetic), at least one shop, a price range. An Advised-against ingredient needs only its reason.
- **Recipes**: instructions, leave-on time, weekly limit, time of day, a skin goal with evidence grade, a skin feel, ingredients, and a source with the claim it supports. A grade above Traditional use needs a study. No Advised-against ingredients.
- **Steps**: a recipe step takes its timer from the recipe's leave-on time.
- **Starter routines**: steps only from free recipes that fit the routine's skin goal, skin feel and time of day. No Patch test step, because the app adds it before new recipes. The Patch test step must be published first.
- **Harvested recipes**: every ingredient is a Tvacha ingredient with an amount and unit, and no hazardous substance remains.
- **Cautions**: what to know before making a recipe, such as turmeric staining. Attach them to an ingredient (`ingredient_caution`) when they hold wherever it is used, or to one recipe (`recipe_caution`). The app shows them under "Before you start".
- **Words** in anything people see: never safe, proven, expert reviewed, dermatologist approved, cure, treat or heal; no medical conditions (acne, eczema, rosacea…); no fairness, whitening or lightening.

The checklist cannot judge content. It does not check that exclusions are complete, that sources say what is claimed, or that ingredient rules beyond grade are kept (no citrus, essential oils, burning spices or baking soda: record those as Advised against).

Every recipe is made fresh for a single use, and leftovers are thrown away, so there is no shelf-life field.
