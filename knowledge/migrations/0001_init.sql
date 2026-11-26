-- Tvacha knowledge base: ingredients, recipes, steps and starter routines.
-- Vocabulary follows GLOSSARY.md. Every entry starts as a draft; only published entries reach people.
-- References are checked when a transaction commits, so a data load can insert rows in any order.

CREATE EXTENSION IF NOT EXISTS citext;

CREATE TABLE skin_goal (
  id text PRIMARY KEY,
  name citext NOT NULL UNIQUE,
  description text NOT NULL
);

CREATE TABLE exclusion (
  id text PRIMARY KEY,
  -- Asked in the questionnaire; a "yes" removes every entry carrying this exclusion.
  question text NOT NULL
);

CREATE TABLE source (
  id text PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('classical_text', 'study', 'other')),
  citation text NOT NULL,
  -- Chapter and verse, page or section.
  locator text,
  url text
);

CREATE TABLE ingredient (
  id text PRIMARY KEY,
  -- One substance in one form: "Turmeric, dried powder" and "Turmeric, fresh root" are different ingredients.
  name citext NOT NULL UNIQUE,
  form text,
  -- Sold as food, or as a single-ingredient cosmetic.
  grade text CHECK (grade IN ('food', 'cosmetic')),
  -- Set when Tvacha advises against putting this on the face.
  advised_against_reason text,
  price_min_eur numeric(7, 2),
  price_max_eur numeric(7, 2),
  -- Path under photos/, such as ingredients/chickpea-flour.jpg.
  photo text,
  -- Internal evidence notes for the developer; never shown to people.
  notes text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'checked', 'published', 'retired'))
);

CREATE TABLE ingredient_shop (
  ingredient_id text NOT NULL REFERENCES ingredient (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  shop text NOT NULL CHECK (shop IN ('indian_grocer', 'tokos', 'supermarket', 'drugstore')),
  PRIMARY KEY (ingredient_id, shop)
);

CREATE TABLE ingredient_exclusion (
  ingredient_id text NOT NULL REFERENCES ingredient (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  exclusion_id text NOT NULL REFERENCES exclusion (id) DEFERRABLE INITIALLY DEFERRED,
  PRIMARY KEY (ingredient_id, exclusion_id)
);

CREATE TABLE alias (
  -- Another name, matched ignoring case and surrounding spaces.
  alias citext PRIMARY KEY CHECK (alias = trim(alias) AND alias <> ''),
  language text,
  ingredient_id text REFERENCES ingredient (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  skin_goal_id text REFERENCES skin_goal (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  CHECK ((ingredient_id IS NULL) <> (skin_goal_id IS NULL))
);

CREATE TABLE recipe (
  id text PRIMARY KEY,
  name citext NOT NULL UNIQUE,
  -- Every recipe is made fresh for one use; leftovers are thrown away.
  instructions text,
  leave_on_seconds integer CHECK (leave_on_seconds > 0),
  max_per_week integer CHECK (max_per_week BETWEEN 1 AND 14),
  time_of_day text CHECK (time_of_day IN ('am', 'pm', 'either')),
  tier text NOT NULL DEFAULT 'paid' CHECK (tier IN ('free', 'paid')),
  -- Path under photos/, such as recipes/besan-pack.jpg: the finished preparation.
  photo text,
  -- Bump when a published recipe changes; people's steps follow the latest version.
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'checked', 'published', 'retired'))
);

CREATE TABLE recipe_ingredient (
  recipe_id text NOT NULL REFERENCES recipe (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  position integer NOT NULL,
  ingredient_id text NOT NULL REFERENCES ingredient (id) DEFERRABLE INITIALLY DEFERRED,
  -- Amount for a single use.
  amount numeric(6, 2) NOT NULL CHECK (amount > 0),
  unit text NOT NULL CHECK (unit IN ('tsp', 'tbsp', 'g', 'ml')),
  PRIMARY KEY (recipe_id, position)
);

CREATE TABLE recipe_skin_goal (
  recipe_id text NOT NULL REFERENCES recipe (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  skin_goal_id text NOT NULL REFERENCES skin_goal (id) DEFERRABLE INITIALLY DEFERRED,
  evidence_grade text NOT NULL CHECK (evidence_grade IN ('traditional_use', 'early_research', 'clinical_evidence')),
  PRIMARY KEY (recipe_id, skin_goal_id)
);

CREATE TABLE recipe_skin_feel (
  recipe_id text NOT NULL REFERENCES recipe (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  skin_feel text NOT NULL CHECK (skin_feel IN ('dry', 'oily', 'combination', 'sensitive')),
  PRIMARY KEY (recipe_id, skin_feel)
);

CREATE TABLE recipe_exclusion (
  recipe_id text NOT NULL REFERENCES recipe (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  exclusion_id text NOT NULL REFERENCES exclusion (id) DEFERRABLE INITIALLY DEFERRED,
  PRIMARY KEY (recipe_id, exclusion_id)
);

CREATE TABLE recipe_source (
  recipe_id text NOT NULL REFERENCES recipe (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  source_id text NOT NULL REFERENCES source (id) DEFERRABLE INITIALLY DEFERRED,
  -- What the source says that this recipe relies on.
  claim text NOT NULL,
  PRIMARY KEY (recipe_id, source_id)
);

-- A shared step: the same content wherever it appears (ADR 0002).
CREATE TABLE step (
  id text PRIMARY KEY,
  name citext NOT NULL UNIQUE,
  note text NOT NULL DEFAULT '',
  recipe_id text REFERENCES recipe (id) DEFERRABLE INITIALLY DEFERRED,
  -- Timer for steps without a recipe; a recipe step uses the recipe's leave-on time.
  timer_on_seconds integer CHECK (timer_on_seconds > 0),
  timer_rest_seconds integer CHECK (timer_rest_seconds >= 0),
  timer_reps integer CHECK (timer_reps >= 1),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'checked', 'published', 'retired')),
  CHECK ((timer_on_seconds IS NULL) = (timer_reps IS NULL))
);

CREATE TABLE starter_routine (
  id text PRIMARY KEY,
  name citext NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  skin_goal_id text NOT NULL REFERENCES skin_goal (id) DEFERRABLE INITIALLY DEFERRED,
  skin_feel text NOT NULL CHECK (skin_feel IN ('dry', 'oily', 'combination', 'sensitive')),
  time_of_day text NOT NULL CHECK (time_of_day IN ('am', 'pm')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'checked', 'published', 'retired'))
);

CREATE TABLE starter_routine_step (
  starter_routine_id text NOT NULL REFERENCES starter_routine (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  position integer NOT NULL,
  step_id text NOT NULL REFERENCES step (id) DEFERRABLE INITIALLY DEFERRED,
  PRIMARY KEY (starter_routine_id, position)
);

-- A recipe carries the exclusions of all its ingredients plus its own.
CREATE VIEW recipe_all_exclusion AS
SELECT ri.recipe_id, ie.exclusion_id
FROM recipe_ingredient ri JOIN ingredient_exclusion ie ON ie.ingredient_id = ri.ingredient_id
UNION
SELECT recipe_id, exclusion_id FROM recipe_exclusion;
