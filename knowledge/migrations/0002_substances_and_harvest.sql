-- Substances (what ingredients are made of) and the harvested reference data about them: names, licensed photos,
-- traditional uses, studies and EU rules. Recipes harvested from sources arrive as drafts whose ingredients may be
-- known only by substance or by the source's wording until someone reviews them.

ALTER TABLE source DROP CONSTRAINT source_kind_check;
ALTER TABLE source ADD CONSTRAINT source_kind_check
  CHECK (kind IN ('classical_text', 'study', 'official_publication', 'database', 'other'));
ALTER TABLE source ADD COLUMN license text, ADD COLUMN retrieved date;

CREATE TABLE substance (
  id text PRIMARY KEY,
  name citext NOT NULL UNIQUE,
  kind text NOT NULL CHECK (kind IN ('plant', 'animal', 'mineral', 'other')),
  botanical_name text,
  family text,
  sanskrit_name text,
  hindi_name text,
  wikidata_id text,
  wikipedia_url text,
  -- Shown with its licence (Wikipedia text is CC BY-SA).
  summary text,
  summary_license text,
  -- Set when the substance must never be put on skin as it is.
  hazard text,
  -- Where the substance entered the knowledge base: the seed list, or the source that named it.
  origin text NOT NULL,
  notes text
);

ALTER TABLE ingredient ADD COLUMN substance_id text REFERENCES substance (id) DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE substance_alias (
  substance_id text NOT NULL REFERENCES substance (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  alias citext NOT NULL,
  language text,
  source_id text REFERENCES source (id) DEFERRABLE INITIALLY DEFERRED,
  PRIMARY KEY (substance_id, alias)
);

-- Openly licensed reference photos; the app's own house-style photos stay on ingredients and recipes.
CREATE TABLE substance_photo (
  substance_id text NOT NULL REFERENCES substance (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  file_page text NOT NULL,
  role text NOT NULL,
  image_url text NOT NULL,
  thumb_url text,
  width integer,
  height integer,
  license text NOT NULL,
  license_url text,
  author text,
  credit text,
  attribution_required boolean NOT NULL,
  source_id text REFERENCES source (id) DEFERRABLE INITIALLY DEFERRED,
  PRIMARY KEY (substance_id, file_page)
);

-- Traditional uses in the source's own words, which may name conditions; never shown to people as written.
CREATE TABLE substance_use (
  substance_id text NOT NULL REFERENCES substance (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  source_id text NOT NULL REFERENCES source (id) DEFERRABLE INITIALLY DEFERRED,
  position integer NOT NULL,
  purpose text NOT NULL,
  preparation text NOT NULL,
  route text NOT NULL CHECK (route IN ('topical', 'internal', 'inhaled', 'other')),
  locator text,
  PRIMARY KEY (substance_id, source_id, position)
);

-- Human studies mentioning the substance with skin or topical use: leads for grading evidence, not a grade.
CREATE TABLE substance_study (
  substance_id text NOT NULL REFERENCES substance (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  pmid text NOT NULL,
  title text NOT NULL,
  journal text,
  year integer,
  query text,
  total_matches integer,
  PRIMARY KEY (substance_id, pmid)
);

-- EU Cosmetics Regulation annexes: II prohibited, III restricted.
CREATE TABLE substance_regulation (
  substance_id text NOT NULL REFERENCES substance (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  annex text NOT NULL,
  reference text NOT NULL,
  substance_name text NOT NULL,
  conditions text,
  source_id text REFERENCES source (id) DEFERRABLE INITIALLY DEFERRED,
  PRIMARY KEY (substance_id, annex, reference)
);

-- Passages of a source kept for review, such as classical verses on face pastes.
CREATE TABLE source_passage (
  source_id text NOT NULL REFERENCES source (id) DEFERRABLE INITIALLY DEFERRED,
  locator text NOT NULL,
  topic text,
  text text NOT NULL,
  -- Substances matched automatically, separated by ";".
  substance_ids text,
  PRIMARY KEY (source_id, locator)
);

ALTER TABLE recipe
  ADD COLUMN kind text,
  ADD COLUMN route text CHECK (route IN ('topical', 'internal', 'inhaled', 'other')),
  -- The source's own statement of what the recipe is for; restate it as a skin goal before checking.
  ADD COLUMN purpose text,
  ADD COLUMN hazards text,
  ADD COLUMN review_notes text,
  ADD COLUMN origin text;

ALTER TABLE recipe_source ADD COLUMN locator text;

ALTER TABLE recipe_ingredient
  ALTER COLUMN ingredient_id DROP NOT NULL,
  ALTER COLUMN amount DROP NOT NULL,
  ALTER COLUMN unit DROP NOT NULL,
  ADD COLUMN substance_id text REFERENCES substance (id) DEFERRABLE INITIALLY DEFERRED,
  ADD COLUMN name_in_source text,
  ADD COLUMN amount_text text,
  ADD CONSTRAINT recipe_ingredient_named CHECK (ingredient_id IS NOT NULL OR substance_id IS NOT NULL OR name_in_source IS NOT NULL);
