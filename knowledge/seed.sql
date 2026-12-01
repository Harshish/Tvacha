-- Starter data. Edit freely, then run: pnpm db:reset

INSERT INTO ingredient (id, name) VALUES ('almond-oil', 'Sweet almond oil');
INSERT INTO ingredient (id, name) VALUES ('aloe-vera-gel', 'Aloe vera gel');
INSERT INTO ingredient (id, name) VALUES ('chickpea-flour', 'Chickpea flour');
INSERT INTO ingredient (id, name) VALUES ('cucumber', 'Cucumber');
INSERT INTO ingredient (id, name) VALUES ('fresh-cream', 'Fresh cream');
INSERT INTO ingredient (id, name) VALUES ('ghee', 'Ghee');
INSERT INTO ingredient (id, name) VALUES ('green-gram-flour', 'Moong dal flour');
INSERT INTO ingredient (id, name) VALUES ('licorice-powder', 'Licorice root powder');
INSERT INTO ingredient (id, name) VALUES ('multani-mitti', 'Fuller''s earth');
INSERT INTO ingredient (id, name) VALUES ('oat-flour', 'Oat flour');
INSERT INTO ingredient (id, name) VALUES ('plain-yogurt', 'Plain yogurt');
INSERT INTO ingredient (id, name) VALUES ('raw-honey', 'Raw honey');
INSERT INTO ingredient (id, name) VALUES ('red-lentil-flour', 'Red lentil flour');
INSERT INTO ingredient (id, name) VALUES ('rice-flour', 'Rice flour');
INSERT INTO ingredient (id, name) VALUES ('rose-water', 'Rose water');
INSERT INTO ingredient (id, name) VALUES ('sandalwood-powder', 'Sandalwood powder');
INSERT INTO ingredient (id, name) VALUES ('sesame-oil', 'Sesame oil');
INSERT INTO ingredient (id, name) VALUES ('turmeric-powder', 'Turmeric, dried powder');
INSERT INTO ingredient (id, name) VALUES ('whole-milk', 'Whole milk');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('besan-malai', 'Besan & malai', 'Chickpea flour softened with fresh cream, for skin that feels tight.', 'Stir the cream into the flour until it is a soft paste.
Smooth it over clean skin, keeping away from your eyes.
Rinse with lukewarm water, moving your fingers in small circles, and pat dry.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('besan-malai', 1, 'chickpea-flour', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('besan-malai', 2, 'fresh-cream', 2, 'tsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('ccras-honey-7', 'Honey glow mask', 'A thin layer of raw honey, the simplest face pack.', 'Warm the jar in your hands so the honey spreads easily.
Smooth a thin layer over clean, damp skin, keeping away from your eyes.
Rinse with lukewarm water and pat dry.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('ccras-honey-7', 1, 'raw-honey', 1, 'tsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('ccras-turmeric-2', 'Haldi & malai', 'A pinch of turmeric in fresh cream, an old kitchen glow mask.', 'Stir the turmeric into the cream until it is evenly yellow.
Spread a thin layer over clean skin, keeping away from your eyes and brows.
Rinse with lukewarm water. If any yellow is left, wash once with a mild cleanser.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('ccras-turmeric-2', 1, 'turmeric-powder', 0.25, 'tsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('ccras-turmeric-2', 2, 'fresh-cream', 1, 'tbsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('chandan-rose', 'Chandan & rose', 'Sandalwood, rose water and aloe for a calm evening.', 'Mix the sandalwood with the rose water.
Stir in the aloe gel until glossy.
Apply evenly and relax.
Rinse with cool water.', 15);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('chandan-rose', 1, 'sandalwood-powder', 1, 'tsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('chandan-rose', 2, 'rose-water', 2, 'tsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('chandan-rose', 3, 'aloe-vera-gel', 1, 'tsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('cucumber-aloe', 'Cucumber & aloe', 'Cool grated cucumber in aloe gel, after a day in the sun.', 'Grate a chilled piece of cucumber finely.
Stir it into the aloe gel.
Lie back and spread it over your face, keeping away from your eyes.
Rinse with cool water and pat dry.', 15);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('cucumber-aloe', 1, 'cucumber', 2, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('cucumber-aloe', 2, 'aloe-vera-gel', 1, 'tbsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('ghee-massage', 'Ghee massage', 'A little warmed ghee pressed into dry patches.', 'Warm the ghee between your palms until it melts.
Press it into dry areas and massage with slow upward strokes for a few minutes.
Wipe off what is left with a warm, damp cloth.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('ghee-massage', 1, 'ghee', 0.5, 'tsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('golden-ubtan', 'Golden ubtan', 'A soft chickpea paste with a pinch of turmeric.', 'Sift the flour and turmeric into a small bowl.
Add rose water a little at a time until it is a soft paste.
Spread a thin layer, keeping away from your eyes.
Rinse with cool water, rubbing gently in small circles.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('golden-ubtan', 1, 'chickpea-flour', 2, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('golden-ubtan', 2, 'turmeric-powder', 0.25, 'tsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('golden-ubtan', 3, 'rose-water', 1.5, 'tbsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('honey-curd', 'Honey & curd', 'Cool yogurt and raw honey for skin that feels tight.', 'Stir the honey into the yogurt until smooth.
Smooth over clean skin with your fingertips.
Rinse with lukewarm water and pat dry.', 15);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('honey-curd', 1, 'plain-yogurt', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('honey-curd', 2, 'raw-honey', 1, 'tsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('masoor-milk', 'Masoor & milk', 'Red lentil flour stirred into cold milk, a classic ubtan.', 'Stir the milk into the flour a little at a time until it is a smooth paste.
Spread a thin layer, keeping away from your eyes.
When it starts to feel firm, wet your fingers and rinse off with light circles.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('masoor-milk', 1, 'red-lentil-flour', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('masoor-milk', 2, 'whole-milk', 2, 'tsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('moong-rose', 'Moong & rose', 'Moong dal flour and rose water, a light morning ubtan.', 'Stir the rose water into the flour until it is a smooth paste.
Spread a thin layer, keeping away from your eyes.
Rinse with cool water, moving your fingers in light circles.', 8);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('moong-rose', 1, 'green-gram-flour', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('moong-rose', 2, 'rose-water', 1, 'tbsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('mukha-abhyanga', 'Mukha abhyanga', 'A slow face massage with warm sesame oil.', 'Warm the oil between your palms.
Massage with light upward strokes, from chin to temples.
Wipe away the excess with a warm, damp cloth.', 5);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('mukha-abhyanga', 1, 'sesame-oil', 0.5, 'tsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('mulethi-milk', 'Mulethi & milk', 'Licorice root powder in cold milk, an old complexion pack.', 'Stir the milk into the licorice powder until it is a smooth paste.
Spread a thin layer over clean skin, keeping away from your eyes.
Rinse with lukewarm water and pat dry.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('mulethi-milk', 1, 'licorice-powder', 1, 'tsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('mulethi-milk', 2, 'whole-milk', 2, 'tsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('multani-mitti-pack', 'Multani mitti', 'Fuller''s earth and rose water, rinsed before it dries.', 'Mix the clay with rose water into a smooth paste.
Apply a thin layer.
Rinse before it dries fully, then moisturise.', 8);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('multani-mitti-pack', 1, 'multani-mitti', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('multani-mitti-pack', 2, 'rose-water', 1, 'tbsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('oat-almond-cream', 'Oat & almond cream', 'Fine oats, yogurt and a few drops of almond oil.', 'Mix the oat flour and yogurt into a cream.
Fold in the almond oil.
Apply in a thin layer.
Rinse with lukewarm water.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('oat-almond-cream', 1, 'oat-flour', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('oat-almond-cream', 2, 'plain-yogurt', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('oat-almond-cream', 3, 'almond-oil', 0.5, 'tsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('oat-honey', 'Oats & honey', 'Oat flour, honey and a little milk, for skin that feels dry.', 'Stir the honey and milk into the oat flour until it is a soft paste.
Smooth it over clean skin, keeping away from your eyes.
Rinse with lukewarm water and pat dry.', 15);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('oat-honey', 1, 'oat-flour', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('oat-honey', 2, 'raw-honey', 1, 'tsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('oat-honey', 3, 'whole-milk', 2, 'tsp');

INSERT INTO recipe (id, name, summary, instructions, leave_on_minutes) VALUES ('rice-curd', 'Rice flour & curd', 'Fine rice flour in cool yogurt, a smooth, soft pack.', 'Stir the yogurt into the rice flour until smooth.
Spread a thin layer over clean skin, keeping away from your eyes.
Rinse with lukewarm water, moving your fingers in light circles.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('rice-curd', 1, 'rice-flour', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('rice-curd', 2, 'plain-yogurt', 1, 'tbsp');
