-- Cautions: what to know before making or using a recipe, such as turmeric staining skin. Unlike an exclusion, a caution
-- rules no one out. A recipe carries the cautions of all its ingredients plus its own, as it does exclusions.

CREATE TABLE caution (
  id text PRIMARY KEY,
  -- Shown to people as written: one plain sentence or two.
  text text NOT NULL
);

CREATE TABLE ingredient_caution (
  ingredient_id text NOT NULL REFERENCES ingredient (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  caution_id text NOT NULL REFERENCES caution (id) DEFERRABLE INITIALLY DEFERRED,
  PRIMARY KEY (ingredient_id, caution_id)
);

CREATE TABLE recipe_caution (
  recipe_id text NOT NULL REFERENCES recipe (id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  caution_id text NOT NULL REFERENCES caution (id) DEFERRABLE INITIALLY DEFERRED,
  PRIMARY KEY (recipe_id, caution_id)
);

CREATE VIEW recipe_all_caution AS
SELECT ri.recipe_id, ic.caution_id
FROM recipe_ingredient ri JOIN ingredient_caution ic ON ic.ingredient_id = ri.ingredient_id
UNION
SELECT recipe_id, caution_id FROM recipe_caution;
