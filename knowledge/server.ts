import { createServer } from 'node:http';
import pg from 'pg';

// Serves GET /recipes to the app, straight from Postgres on every request.

const port = Number(process.env.PORT ?? 8787);
const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? 'postgres://tvacha:tvacha@127.0.0.1:5433/tvacha',
});

export type Recipe = {
  id: string;
  name: string;
  summary: string;
  goal: 'dry-feel' | 'even-tone-after-sun';
  timeOfDay: 'am' | 'pm' | 'either';
  steps: string[];
  leaveOnMinutes: number;
  ingredients: { id: string; name: string; color: string; amount: number; unit: string }[];
};

async function recipes(): Promise<Recipe[]> {
  const { rows } = await db.query<Recipe & { instructions: string }>(`
    SELECT r.id, r.name, r.summary, r.goal, r.time_of_day AS "timeOfDay", r.instructions,
      r.leave_on_minutes AS "leaveOnMinutes",
      coalesce((
        SELECT json_agg(json_build_object(
          'id', i.id, 'name', i.name, 'color', i.color, 'amount', ri.amount, 'unit', ri.unit) ORDER BY ri.position)
        FROM recipe_ingredient ri JOIN ingredient i ON i.id = ri.ingredient_id
        WHERE ri.recipe_id = r.id
      ), '[]') AS ingredients
    FROM recipe r
    ORDER BY r.name`);
  return rows.map(({ instructions, ...recipe }) => ({
    ...recipe,
    steps: instructions.split('\n').map(line => line.trim()).filter(Boolean),
  }));
}

createServer(async (request, response) => {
  // The browser preview runs on another origin.
  response.setHeader('Access-Control-Allow-Origin', '*');
  if (request.method !== 'GET' || request.url !== '/recipes') {
    response.writeHead(404).end();
    return;
  }
  try {
    const body = JSON.stringify(await recipes());
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(body);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    response.writeHead(503).end();
  }
}).listen(port, '0.0.0.0', () => console.log(`Serving http://0.0.0.0:${port}/recipes`));
