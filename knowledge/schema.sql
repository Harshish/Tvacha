-- Tvacha recipes. Loaded on a fresh database, before seed.sql. Change it, then run: pnpm db:reset

CREATE TABLE ingredient (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  -- How it looks in the bowl; the app paints recipe swatches from it.
  color text NOT NULL DEFAULT '#d2b68c' CHECK (color ~ '^#[0-9a-f]{6}$')
);

CREATE TABLE recipe (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  summary text NOT NULL DEFAULT '',
  goal text NOT NULL CHECK (goal IN ('dry-feel', 'even-tone-after-sun')),
  time_of_day text NOT NULL DEFAULT 'either' CHECK (time_of_day IN ('am', 'pm', 'either')),
  -- One step per line.
  instructions text NOT NULL DEFAULT '',
  leave_on_minutes integer NOT NULL CHECK (leave_on_minutes > 0)
);

CREATE TABLE recipe_ingredient (
  recipe_id text NOT NULL REFERENCES recipe (id) ON DELETE CASCADE,
  position integer NOT NULL,
  ingredient_id text NOT NULL REFERENCES ingredient (id),
  amount numeric(6, 2) NOT NULL CHECK (amount > 0),
  unit text NOT NULL CHECK (unit IN ('tsp', 'tbsp', 'g', 'ml')),
  PRIMARY KEY (recipe_id, position)
);
