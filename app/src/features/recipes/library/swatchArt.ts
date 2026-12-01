import { parts, type LibraryIngredient, type LibraryRecipe } from '@/domain/library';

// Mix swatch: each recipe drawn as its bowl seen from above, painted with its ingredients' colours in proportion,
// swirled as if half-stirred, with a pen rim, a stirring line and the bindu at its centre. Seeded by id, so stable.
// All geometry is in a 100 × 100 box centred on (50, 50).

// FNV-1a.
export const hash = (text: string) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};

// Mulberry32.
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};

export const at = (r: number, a: number) => [50 + r * Math.cos(a), 50 + r * Math.sin(a)] as const;
export const pt = ([x, y]: readonly [number, number]) => `${x.toFixed(2)} ${y.toFixed(2)}`;
// Radius of the paste inside the bowl.
export const paste = 38;

export type Wedge = { item: LibraryIngredient; d?: string; color: string; mid: number };
export type SwatchArt = {
  wedges: Wedge[];
  specks: { x: number; y: number; r: number; color: string }[];
  rim: string;
  stir: string;
};

function draw(recipe: LibraryRecipe): SwatchArt {
  const random = seeded(hash(recipe.id));
  const total = recipe.ingredients.reduce((sum, item) => sum + parts(item), 0);
  const swirl = 0.9 + random() * 0.5;
  let angle = random() * Math.PI * 2;
  const start = angle;
  const wedges = recipe.ingredients.map(item => {
    const from = angle;
    const to = angle + (parts(item) / total) * Math.PI * 2;
    angle = to;
    // A lone ingredient fills the whole bowl, drawn as a circle.
    const d =
      recipe.ingredients.length === 1
        ? undefined
        : `M50 50Q${pt(at(paste * 0.55, from - swirl))} ${pt(at(paste, from))}A${paste} ${paste} 0 ${to - from > Math.PI ? 1 : 0} 1 ${pt(at(paste, to))}` +
          `Q${pt(at(paste * 0.55, to - swirl))} 50 50Z`;
    return { item, d, color: item.color, mid: (from + to) / 2 };
  });
  const specks = recipe.ingredients.flatMap(item => {
    if (!item.speck) return [];
    return Array.from({ length: Math.min(18, 6 + Math.round(parts(item) * 4)) }, () => {
      const [x, y] = at(Math.sqrt(random()) * paste * 0.9, random() * Math.PI * 2);
      return { x, y, r: 0.6 + random() * 0.7, color: item.color };
    });
  });
  const [p1, p2] = [random() * 6, random() * 6];
  const rim = Array.from({ length: 64 }, (_, i) => {
    const a = (i / 64) * Math.PI * 2;
    return pt(at(46 + 0.7 * Math.sin(3 * a + p1) + 0.4 * Math.sin(7 * a + p2), a));
  });
  const stir = Array.from({ length: 40 }, (_, i) =>
    pt(at(2 + (i / 39) * 17, start + (i / 39) * Math.PI * 3)),
  );
  return { wedges, specks, rim: `M${rim.join('L')}Z`, stir: `M${stir.join('L')}` };
}

// The art is drawn once per recipe as loaded; a fresh load redraws it, in case its ingredients changed.
const arts = new WeakMap<LibraryRecipe, SwatchArt>();
export function swatch(recipe: LibraryRecipe) {
  let art = arts.get(recipe);
  if (!art) {
    art = draw(recipe);
    arts.set(recipe, art);
  }
  return art;
}

export type StudyLabel = { item: LibraryIngredient; x: number; y: number; ly: number; dir: 1 | -1 };

// Where each ingredient's label sits around a swatch of `size` centred at (cx, cy) in a box `height` tall: beside
// the bowl on the side its wedge faces (`dir`), at `ly`, pushed down past the one above, then the side is shifted
// up if it runs off the bottom. (x, y) is where its leader line starts on the wedge.
export function studyLabels(
  recipe: LibraryRecipe,
  cx: number,
  cy: number,
  size: number,
  height: number,
) {
  const r = ((paste - 6) / 100) * size;
  const labels: StudyLabel[] = swatch(recipe).wedges.map(({ item, mid }) => {
    const y = cy + r * Math.sin(mid);
    return { item, x: cx + r * Math.cos(mid), y, ly: y, dir: Math.cos(mid) >= 0 ? 1 : -1 };
  });
  for (const dir of [1, -1]) {
    const side = labels.filter(l => l.dir === dir).sort((a, b) => a.y - b.y);
    side.forEach((l, i) => {
      l.ly = Math.max(l.y, i ? side[i - 1].ly + 52 : 22);
    });
    const over = side.length ? side[side.length - 1].ly - (height - 22) : 0;
    if (over > 0) {
      side.forEach(l => {
        l.ly = Math.max(22, l.ly - over);
      });
    }
  }
  return labels;
}
