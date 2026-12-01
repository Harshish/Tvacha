-- Starter data. Edit freely, then run: pnpm db:reset

INSERT INTO ingredient (id, name, color) VALUES ('almond-oil', 'Sweet almond oil', '#eed98f');
INSERT INTO ingredient (id, name, color) VALUES ('aloe-vera-gel', 'Aloe vera gel', '#bfe0b0');
INSERT INTO ingredient (id, name, color) VALUES ('chickpea-flour', 'Chickpea flour', '#ebcb7e');
INSERT INTO ingredient (id, name, color) VALUES ('cucumber', 'Cucumber', '#b9d98f');
INSERT INTO ingredient (id, name, color) VALUES ('fresh-cream', 'Fresh cream', '#f6efe0');
INSERT INTO ingredient (id, name, color) VALUES ('ghee', 'Ghee', '#f0cf6a');
INSERT INTO ingredient (id, name, color) VALUES ('green-gram-flour', 'Moong dal flour', '#e4d79b');
INSERT INTO ingredient (id, name, color) VALUES ('licorice-powder', 'Licorice root powder', '#c9a26b');
INSERT INTO ingredient (id, name, color) VALUES ('multani-mitti', 'Fuller''s earth', '#bfae93');
INSERT INTO ingredient (id, name, color) VALUES ('oat-flour', 'Oat flour', '#e6d6b3');
INSERT INTO ingredient (id, name, color) VALUES ('plain-yogurt', 'Plain yogurt', '#f3ebdc');
INSERT INTO ingredient (id, name, color) VALUES ('raw-honey', 'Raw honey', '#e9a62b');
INSERT INTO ingredient (id, name, color) VALUES ('red-lentil-flour', 'Red lentil flour', '#e8a77a');
INSERT INTO ingredient (id, name, color) VALUES ('rice-flour', 'Rice flour', '#f1ece2');
INSERT INTO ingredient (id, name, color) VALUES ('rose-water', 'Rose water', '#f3b3c0');
INSERT INTO ingredient (id, name, color) VALUES ('sandalwood-powder', 'Sandalwood powder', '#d9ae7e');
INSERT INTO ingredient (id, name, color) VALUES ('sesame-oil', 'Sesame oil', '#ddb866');
INSERT INTO ingredient (id, name, color) VALUES ('turmeric-powder', 'Turmeric, dried powder', '#f2a71b');
INSERT INTO ingredient (id, name, color) VALUES ('whole-milk', 'Whole milk', '#f8f4ea');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('besan-malai', 'Besan & malai', 'Chickpea flour softened with fresh cream, for skin that feels tight.', 'dry-feel', 'either', 'Stir the cream into the flour until it is a soft paste.
Smooth it over clean skin, keeping away from your eyes.
Rinse with lukewarm water, moving your fingers in small circles, and pat dry.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('besan-malai', 1, 'chickpea-flour', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('besan-malai', 2, 'fresh-cream', 2, 'tsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('ccras-honey-7', 'Honey glow mask', 'A thin layer of raw honey, the simplest face pack.', 'even-tone-after-sun', 'either', 'Warm the jar in your hands so the honey spreads easily.
Smooth a thin layer over clean, damp skin, keeping away from your eyes.
Rinse with lukewarm water and pat dry.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('ccras-honey-7', 1, 'raw-honey', 1, 'tsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('ccras-turmeric-2', 'Haldi & malai', 'A pinch of turmeric in fresh cream, an old kitchen glow mask.', 'even-tone-after-sun', 'pm', 'Stir the turmeric into the cream until it is evenly yellow.
Spread a thin layer over clean skin, keeping away from your eyes and brows.
Rinse with lukewarm water. If any yellow is left, wash once with a mild cleanser.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('ccras-turmeric-2', 1, 'turmeric-powder', 0.25, 'tsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('ccras-turmeric-2', 2, 'fresh-cream', 1, 'tbsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('chandan-rose', 'Chandan & rose', 'Sandalwood, rose water and aloe for a calm evening.', 'even-tone-after-sun', 'pm', 'Mix the sandalwood with the rose water.
Stir in the aloe gel until glossy.
Apply evenly and relax.
Rinse with cool water.', 15);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('chandan-rose', 1, 'sandalwood-powder', 1, 'tsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('chandan-rose', 2, 'rose-water', 2, 'tsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('chandan-rose', 3, 'aloe-vera-gel', 1, 'tsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('cucumber-aloe', 'Cucumber & aloe', 'Cool grated cucumber in aloe gel, after a day in the sun.', 'even-tone-after-sun', 'pm', 'Grate a chilled piece of cucumber finely.
Stir it into the aloe gel.
Lie back and spread it over your face, keeping away from your eyes.
Rinse with cool water and pat dry.', 15);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('cucumber-aloe', 1, 'cucumber', 2, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('cucumber-aloe', 2, 'aloe-vera-gel', 1, 'tbsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('ghee-massage', 'Ghee massage', 'A little warmed ghee pressed into dry patches.', 'dry-feel', 'pm', 'Warm the ghee between your palms until it melts.
Press it into dry areas and massage with slow upward strokes for a few minutes.
Wipe off what is left with a warm, damp cloth.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('ghee-massage', 1, 'ghee', 0.5, 'tsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('golden-ubtan', 'Golden ubtan', 'A soft chickpea paste with a pinch of turmeric.', 'even-tone-after-sun', 'either', 'Sift the flour and turmeric into a small bowl.
Add rose water a little at a time until it is a soft paste.
Spread a thin layer, keeping away from your eyes.
Rinse with cool water, rubbing gently in small circles.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('golden-ubtan', 1, 'chickpea-flour', 2, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('golden-ubtan', 2, 'turmeric-powder', 0.25, 'tsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('golden-ubtan', 3, 'rose-water', 1.5, 'tbsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('honey-curd', 'Honey & curd', 'Cool yogurt and raw honey for skin that feels tight.', 'dry-feel', 'pm', 'Stir the honey into the yogurt until smooth.
Smooth over clean skin with your fingertips.
Rinse with lukewarm water and pat dry.', 15);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('honey-curd', 1, 'plain-yogurt', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('honey-curd', 2, 'raw-honey', 1, 'tsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('masoor-milk', 'Masoor & milk', 'Red lentil flour stirred into cold milk, a classic ubtan.', 'even-tone-after-sun', 'either', 'Stir the milk into the flour a little at a time until it is a smooth paste.
Spread a thin layer, keeping away from your eyes.
When it starts to feel firm, wet your fingers and rinse off with light circles.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('masoor-milk', 1, 'red-lentil-flour', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('masoor-milk', 2, 'whole-milk', 2, 'tsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('moong-rose', 'Moong & rose', 'Moong dal flour and rose water, a light morning ubtan.', 'even-tone-after-sun', 'am', 'Stir the rose water into the flour until it is a smooth paste.
Spread a thin layer, keeping away from your eyes.
Rinse with cool water, moving your fingers in light circles.', 8);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('moong-rose', 1, 'green-gram-flour', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('moong-rose', 2, 'rose-water', 1, 'tbsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('mukha-abhyanga', 'Mukha abhyanga', 'A slow face massage with warm sesame oil.', 'dry-feel', 'pm', 'Warm the oil between your palms.
Massage with light upward strokes, from chin to temples.
Wipe away the excess with a warm, damp cloth.', 5);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('mukha-abhyanga', 1, 'sesame-oil', 0.5, 'tsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('mulethi-milk', 'Mulethi & milk', 'Licorice root powder in cold milk, an old complexion pack.', 'even-tone-after-sun', 'pm', 'Stir the milk into the licorice powder until it is a smooth paste.
Spread a thin layer over clean skin, keeping away from your eyes.
Rinse with lukewarm water and pat dry.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('mulethi-milk', 1, 'licorice-powder', 1, 'tsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('mulethi-milk', 2, 'whole-milk', 2, 'tsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('multani-mitti-pack', 'Multani mitti', 'Fuller''s earth and rose water, rinsed before it dries.', 'even-tone-after-sun', 'either', 'Mix the clay with rose water into a smooth paste.
Apply a thin layer.
Rinse before it dries fully, then moisturise.', 8);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('multani-mitti-pack', 1, 'multani-mitti', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('multani-mitti-pack', 2, 'rose-water', 1, 'tbsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('oat-almond-cream', 'Oat & almond cream', 'Fine oats, yogurt and a few drops of almond oil.', 'dry-feel', 'either', 'Mix the oat flour and yogurt into a cream.
Fold in the almond oil.
Apply in a thin layer.
Rinse with lukewarm water.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('oat-almond-cream', 1, 'oat-flour', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('oat-almond-cream', 2, 'plain-yogurt', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('oat-almond-cream', 3, 'almond-oil', 0.5, 'tsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('oat-honey', 'Oats & honey', 'Oat flour, honey and a little milk, for skin that feels dry.', 'dry-feel', 'pm', 'Stir the honey and milk into the oat flour until it is a soft paste.
Smooth it over clean skin, keeping away from your eyes.
Rinse with lukewarm water and pat dry.', 15);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('oat-honey', 1, 'oat-flour', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('oat-honey', 2, 'raw-honey', 1, 'tsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('oat-honey', 3, 'whole-milk', 2, 'tsp');

INSERT INTO recipe (id, name, summary, goal, time_of_day, instructions, leave_on_minutes) VALUES ('rice-curd', 'Rice flour & curd', 'Fine rice flour in cool yogurt, a smooth, soft pack.', 'even-tone-after-sun', 'either', 'Stir the yogurt into the rice flour until smooth.
Spread a thin layer over clean skin, keeping away from your eyes.
Rinse with lukewarm water, moving your fingers in light circles.', 10);
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('rice-curd', 1, 'rice-flour', 1, 'tbsp');
INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES ('rice-curd', 2, 'plain-yogurt', 1, 'tbsp');
