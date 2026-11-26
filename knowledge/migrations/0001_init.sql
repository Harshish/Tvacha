-- Tvacha knowledge base: ingredients, recipes, steps and starter routines.
-- Vocabulary follows GLOSSARY.md. Every entry starts as a draft; only published entries reach people.

CREATE TABLE skin_goal (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  description TEXT NOT NULL
) STRICT;

CREATE TABLE exclusion (
  id TEXT PRIMARY KEY,
  -- Asked in the questionnaire; a "yes" removes every entry carrying this exclusion.
  question TEXT NOT NULL
) STRICT;

CREATE TABLE source (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('classical_text', 'study', 'other')),
  citation TEXT NOT NULL,
  -- Chapter and verse, page or section.
  locator TEXT,
  url TEXT
) STRICT;

CREATE TABLE ingredient (
  id TEXT PRIMARY KEY,
  -- One substance in one form: "Turmeric, dried powder" and "Turmeric, fresh root" are different ingredients.
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  form TEXT,
  -- Sold as food, or as a single-ingredient cosmetic.
  grade TEXT CHECK (grade IN ('food', 'cosmetic')),
  -- Set when Tvacha advises against putting this on the face.
  advised_against_reason TEXT,
  price_min_eur REAL,
  price_max_eur REAL,
  -- Path under photos/, such as ingredients/chickpea-flour.jpg.
  photo TEXT,
  -- Internal evidence notes for the developer; never shown to people.
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'checked', 'published', 'retired'))
) STRICT;

CREATE TABLE ingredient_shop (
  ingredient_id TEXT NOT NULL REFERENCES ingredient (id) ON DELETE CASCADE,
  shop TEXT NOT NULL CHECK (shop IN ('indian_grocer', 'tokos', 'supermarket', 'drugstore')),
  PRIMARY KEY (ingredient_id, shop)
) STRICT;

CREATE TABLE ingredient_exclusion (
  ingredient_id TEXT NOT NULL REFERENCES ingredient (id) ON DELETE CASCADE,
  exclusion_id TEXT NOT NULL REFERENCES exclusion (id),
  PRIMARY KEY (ingredient_id, exclusion_id)
) STRICT;

CREATE TABLE alias (
  -- Another name, matched ignoring case and surrounding spaces.
  alias TEXT PRIMARY KEY COLLATE NOCASE CHECK (alias = trim(alias) AND alias <> ''),
  language TEXT,
  ingredient_id TEXT REFERENCES ingredient (id) ON DELETE CASCADE,
  skin_goal_id TEXT REFERENCES skin_goal (id) ON DELETE CASCADE,
  CHECK ((ingredient_id IS NULL) <> (skin_goal_id IS NULL))
) STRICT;

CREATE TABLE recipe (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  -- Every recipe is made fresh for one use; leftovers are thrown away.
  instructions TEXT,
  leave_on_seconds INTEGER CHECK (leave_on_seconds > 0),
  max_per_week INTEGER CHECK (max_per_week BETWEEN 1 AND 14),
  time_of_day TEXT CHECK (time_of_day IN ('am', 'pm', 'either')),
  tier TEXT NOT NULL DEFAULT 'paid' CHECK (tier IN ('free', 'paid')),
  -- Path under photos/, such as recipes/besan-pack.jpg: the finished preparation.
  photo TEXT,
  -- Bump when a published recipe changes; people's steps follow the latest version.
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'checked', 'published', 'retired'))
) STRICT;

CREATE TABLE recipe_ingredient (
  recipe_id TEXT NOT NULL REFERENCES recipe (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  ingredient_id TEXT NOT NULL REFERENCES ingredient (id),
  -- Amount for a single use.
  amount REAL NOT NULL CHECK (amount > 0),
  unit TEXT NOT NULL CHECK (unit IN ('tsp', 'tbsp', 'g', 'ml')),
  PRIMARY KEY (recipe_id, position)
) STRICT;

CREATE TABLE recipe_skin_goal (
  recipe_id TEXT NOT NULL REFERENCES recipe (id) ON DELETE CASCADE,
  skin_goal_id TEXT NOT NULL REFERENCES skin_goal (id),
  evidence_grade TEXT NOT NULL CHECK (evidence_grade IN ('traditional_use', 'early_research', 'clinical_evidence')),
  PRIMARY KEY (recipe_id, skin_goal_id)
) STRICT;

CREATE TABLE recipe_skin_feel (
  recipe_id TEXT NOT NULL REFERENCES recipe (id) ON DELETE CASCADE,
  skin_feel TEXT NOT NULL CHECK (skin_feel IN ('dry', 'oily', 'combination', 'sensitive')),
  PRIMARY KEY (recipe_id, skin_feel)
) STRICT;

CREATE TABLE recipe_exclusion (
  recipe_id TEXT NOT NULL REFERENCES recipe (id) ON DELETE CASCADE,
  exclusion_id TEXT NOT NULL REFERENCES exclusion (id),
  PRIMARY KEY (recipe_id, exclusion_id)
) STRICT;

CREATE TABLE recipe_source (
  recipe_id TEXT NOT NULL REFERENCES recipe (id) ON DELETE CASCADE,
  source_id TEXT NOT NULL REFERENCES source (id),
  -- What the source says that this recipe relies on.
  claim TEXT NOT NULL,
  PRIMARY KEY (recipe_id, source_id)
) STRICT;

-- A shared step: the same content wherever it appears (ADR 0002).
CREATE TABLE step (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  note TEXT NOT NULL DEFAULT '',
  recipe_id TEXT REFERENCES recipe (id),
  -- Timer for steps without a recipe; a recipe step uses the recipe's leave-on time.
  timer_on_seconds INTEGER CHECK (timer_on_seconds > 0),
  timer_rest_seconds INTEGER CHECK (timer_rest_seconds >= 0),
  timer_reps INTEGER CHECK (timer_reps >= 1),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'checked', 'published', 'retired')),
  CHECK ((timer_on_seconds IS NULL) = (timer_reps IS NULL))
) STRICT;

CREATE TABLE starter_routine (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  description TEXT NOT NULL DEFAULT '',
  skin_goal_id TEXT NOT NULL REFERENCES skin_goal (id),
  skin_feel TEXT NOT NULL CHECK (skin_feel IN ('dry', 'oily', 'combination', 'sensitive')),
  time_of_day TEXT NOT NULL CHECK (time_of_day IN ('am', 'pm')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'checked', 'published', 'retired'))
) STRICT;

CREATE TABLE starter_routine_step (
  starter_routine_id TEXT NOT NULL REFERENCES starter_routine (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  step_id TEXT NOT NULL REFERENCES step (id),
  PRIMARY KEY (starter_routine_id, position)
) STRICT;

-- A recipe carries the exclusions of all its ingredients plus its own.
CREATE VIEW recipe_all_exclusion AS
SELECT ri.recipe_id, ie.exclusion_id
FROM recipe_ingredient ri JOIN ingredient_exclusion ie ON ie.ingredient_id = ri.ingredient_id
UNION
SELECT recipe_id, exclusion_id FROM recipe_exclusion;
