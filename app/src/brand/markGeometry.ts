// The Tvacha mark: three peacock plumes fanned from one gold bead, built on the golden ratio.
// Pure geometry with no React Native imports, so scripts/export-brand.ts can draw the static exports from it.
//
// Construction (all from phi):
// - each plume is widest 1/phi of the way up; its width there is 1/phi^2 of its length
// - Bezier handles sit on phi divisions; tips are drawn to a point
// - the eye is a phi ellipse (height = phi x width); the blue heart is 1/phi of the gold
// - the side plumes fan at 36 degrees, the golden triangle's apex angle
// - each side plume is sqrt(1/phi) of the centre's length, so it has 1/phi of its area
// - the bead's diameter is 1/phi^2 of the centre plume's width

export const PHI = (1 + Math.sqrt(5)) / 2;

export const markColors = {
  deep: '#0d7468',
  light: '#22a98f',
  gold: '#ffc400',
  vein: '#7fd6c2',
  eye: '#24489a',
  shine: '#cfe0ff',
};

type Point = [number, number];
type Segment = [Point, Point, Point, Point];
type Oval = { cx: number; cy: number; rx: number; ry: number };

export type Plume = {
  /** Degrees clockwise from upright, about the bead. */
  angle: number;
  /** Outline, pointing up from the origin. */
  d: string;
  /** Quill line from near the base to the bottom of the eye. */
  vein: { y1: number; y2: number };
  eye: Oval;
  heart: Oval;
  shine: Oval;
};

const centreLength = 96;
export const fanAngle = 36;
const round = (v: number) => Math.round(v * 100) / 100;

function outline(L: number) {
  const w = L / (2 * PHI ** 2);
  const yw = L / PHI;
  const a = w / PHI ** 2;
  const b = yw / PHI ** 2;
  const c = yw / PHI;
  const d = yw + (L - yw) / PHI;
  const tx = w / PHI ** 3;
  const ty = L - (L - yw) / PHI ** 3;
  const segments: Segment[] = [
    [
      [0, 0],
      [-a, -b],
      [-w, -c],
      [-w, -yw],
    ],
    [
      [-w, -yw],
      [-w, -d],
      [-tx, -ty],
      [0, -L],
    ],
    [
      [0, -L],
      [tx, -ty],
      [w, -d],
      [w, -yw],
    ],
    [
      [w, -yw],
      [w, -c],
      [a, -b],
      [0, 0],
    ],
  ];
  return { w, yw, segments };
}

function plume(L: number, angle: number): Plume & { segments: Segment[] } {
  const { w, yw, segments } = outline(L);
  const path =
    'M0 0 ' +
    segments
      .map(
        s =>
          'C' +
          s
            .slice(1)
            .map(p => `${round(p[0])} ${round(p[1])}`)
            .join(' '),
      )
      .join(' ') +
    'Z';
  const eye = { cx: 0, cy: -yw, rx: w / PHI, ry: w };
  return {
    angle,
    d: path,
    segments,
    vein: { y1: -L * 0.04, y2: -(yw - w) },
    eye,
    heart: { cx: 0, cy: -yw + w / PHI ** 4, rx: eye.rx / PHI, ry: eye.ry / PHI },
    shine: {
      cx: -eye.rx / PHI ** 2.5,
      cy: -yw - eye.ry / PHI ** 2.5,
      rx: eye.rx / PHI ** 3,
      ry: eye.ry / PHI ** 3,
    },
  };
}

const sideLength = centreLength * Math.sqrt(1 / PHI);
// Back to front: the side plumes sit behind the centre one.
const drawn = [plume(sideLength, -fanAngle), plume(sideLength, fanAngle), plume(centreLength, 0)];

export const plumes: Plume[] = drawn.map(({ segments: _, ...p }) => p);
export const beadRadius = outline(centreLength).w / PHI ** 2;

// Fit a square view box around the artwork (bead at the origin), with room for the gold stroke.
function bounds() {
  const rotate = ([x, y]: Point, deg: number): Point => {
    const r = (deg * Math.PI) / 180;
    return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
  };
  const at = (s: Segment, t: number): Point =>
    [0, 1].map(
      i =>
        (1 - t) ** 3 * s[0][i] +
        3 * (1 - t) ** 2 * t * s[1][i] +
        3 * (1 - t) * t ** 2 * s[2][i] +
        t ** 3 * s[3][i],
    ) as Point;
  let [x0, y0, x1, y1] = [-beadRadius, -beadRadius, beadRadius, beadRadius];
  for (const p of drawn)
    for (const s of p.segments)
      for (let i = 0; i <= 40; i++) {
        const [x, y] = rotate(at(s, i / 40), p.angle);
        [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
      }
  const pad = 2;
  const side = Math.max(x1 - x0, y1 - y0) + pad * 2;
  return {
    x: round((x0 + x1) / 2 - side / 2),
    y: round((y0 + y1) / 2 - side / 2),
    size: round(side),
  };
}

/** Square view box in artwork units. The bead, and the foot of every plume, is at (0, 0). */
export const markBox = bounds();

/** The mark as a standalone SVG document, for static exports. */
export function markSvg(
  { x, y, size } = markBox,
  idPrefix = 'tvacha',
): { defs: string; body: string; viewBox: string } {
  const c = markColors;
  const oval = (o: Oval, fill: string, extra = '') =>
    `<ellipse cx="${round(o.cx)}" cy="${round(o.cy)}" rx="${round(o.rx)}" ry="${round(o.ry)}" fill="${fill}"${extra}/>`;
  const defs = `<linearGradient id="${idPrefix}-plume" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c.deep}"/><stop offset="1" stop-color="${c.light}"/></linearGradient>`;
  const body =
    plumes
      .map(
        p =>
          `<g transform="rotate(${p.angle})"><path d="${p.d}" fill="url(#${idPrefix}-plume)" stroke="${c.gold}" stroke-width="3" stroke-linejoin="round"/>` +
          `<path d="M0 ${round(p.vein.y1)} V${round(p.vein.y2)}" stroke="${c.vein}" stroke-width="2" stroke-linecap="round"/>` +
          oval(p.eye, c.gold) +
          oval(p.heart, c.eye) +
          oval(p.shine, c.shine, ' opacity="0.75"') +
          '</g>',
      )
      .join('') + `<circle r="${round(beadRadius)}" fill="${c.gold}"/>`;
  return { defs, body, viewBox: `${x} ${y} ${size} ${size}` };
}
