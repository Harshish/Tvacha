-- What the app needs to show a recipe in its library: a one-line summary under the name, and each ingredient's colour
-- as it looks in the bowl (the app paints each recipe's swatch from its ingredients).

ALTER TABLE recipe ADD COLUMN summary text;
ALTER TABLE ingredient ADD COLUMN color text CHECK (color ~ '^#[0-9a-f]{6}$');
