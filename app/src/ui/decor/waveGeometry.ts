// Cosine half-waves as cubic Béziers: from crest to trough over `h`, controls 0.3642·h in from each end.
const k = 0.3642;

export type Point = [number, number];

// Alternating crests and troughs every `h` from `from` (shifted left by `phase`) past `to`, around `mid` ± `amp`.
export const crests = (
  from: number,
  to: number,
  h: number,
  mid: number,
  amp: number,
  phase = 0,
): Point[] => {
  const points: Point[] = [];
  for (let i = 0, x = from - phase; x <= to + h; i++, x += h)
    points.push([x, mid + (i % 2 ? amp : -amp)]);
  return points;
};

// Path commands through the points left to right.
export const forward = (p: Point[], h: number) =>
  p
    .slice(1)
    .map(([x, y], i) => `C${p[i][0] + k * h} ${p[i][1]} ${x - k * h} ${y} ${x} ${y}`)
    .join('');

// Path commands through the points right to left.
export const backward = (p: Point[], h: number) =>
  p
    .slice(0, -1)
    .reverse()
    .map(([x, y], i) => {
      const [px, py] = p[p.length - 1 - i];
      return `C${px - k * h} ${py} ${x + k * h} ${y} ${x} ${y}`;
    })
    .join('');
