-- Tvacha recipes. Loaded on a fresh database, before seed.sql. Change it, then run: pnpm db:reset

CREATE TABLE ingredient (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE recipe (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  summary text NOT NULL DEFAULT '',
  -- One step per line.
  instructions text NOT NULL DEFAULT '',
  leave_on_minutes integer CHECK (leave_on_minutes > 0)
);

CREATE TABLE recipe_ingredient (
  recipe_id text NOT NULL REFERENCES recipe (id) ON DELETE CASCADE,
  position integer NOT NULL,
  ingredient_id text NOT NULL REFERENCES ingredient (id),
  amount numeric(6, 2) NOT NULL CHECK (amount > 0),
  unit text NOT NULL CHECK (unit IN ('tsp', 'tbsp', 'g', 'ml')),
  PRIMARY KEY (recipe_id, position)
);
