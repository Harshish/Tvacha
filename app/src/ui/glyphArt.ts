// Duotone illustrations on a 32-unit grid: a soft colour blob (`wash`) behind indigo line art (`line`), with
// `dots` drawn as heavier round points. Plain path data, so the same art renders in tests and tooling.

export type GlyphTone = 'gold' | 'sage' | 'sky' | 'accent' | 'sand';
export type GlyphArt = { tone: GlyphTone; wash: string; line: string[]; dots?: string };

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

const petals = [0, 1, 2, 3, 4].map(i => {
  const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
  return circle(+(16 + 4.6 * Math.cos(a)).toFixed(2), +(14 + 4.6 * Math.sin(a)).toFixed(2), 3.6);
});

export const glyphArt = {
  // Skincare steps.
  dropper: {
    tone: 'sky',
    wash: circle(15, 22, 7),
    line: [
      'M11 17.5a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3V25a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3z',
      'M13 14.5v-3h6v3',
      'M14.5 11.5V7a1.5 1.5 0 0 1 3 0v4.5',
      'M11 21h10',
      'M25 6.5v4M23 8.5h4',
    ],
  },
  drop: {
    tone: 'gold',
    wash: circle(17.5, 20, 7),
    line: [
      'M16 4.5c3.8 4.6 7.5 8.8 7.5 13.5a7.5 7.5 0 0 1-15 0c0-4.7 3.7-8.9 7.5-13.5z',
      'M12.4 18.8a3.8 3.8 0 0 0 3.2 3.4',
    ],
  },
  bubbles: {
    tone: 'sky',
    wash: circle(14.5, 19.5, 7.5),
    line: [
      circle(13, 18.5, 6.5),
      circle(22, 10.5, 4),
      circle(23, 22.5, 3),
      circle(9, 7.5, 1.8),
      'M9.6 17.2a3.6 3.6 0 0 1 2.6-2.4',
    ],
  },
  steam: {
    tone: 'sand',
    wash: circle(17, 21.5, 7),
    line: [
      'M5.5 17h21c0 5.5-4.7 9.5-10.5 9.5S5.5 22.5 5.5 17z',
      'M11 13.5c-1.6-1.6 1.6-2.8 0-5',
      'M16 13.5c-1.6-1.6 1.6-2.8 0-5',
      'M21 13.5c-1.6-1.6 1.6-2.8 0-5',
    ],
  },
  scrub: {
    tone: 'sand',
    wash: circle(17.5, 17.5, 9),
    line: [circle(16, 16, 10)],
    dots: 'M12 11.5h.01M17 10.5h.01M21 14.5h.01M12.5 17h.01M17 19.5h.01M11.5 21.5h.01M21.5 20.5h.01',
  },
  mask: {
    tone: 'sage',
    wash: circle(16.5, 17.5, 9),
    line: [
      'M16 4.5c5.5 0 9 4.6 9 10.5S21.4 27.5 16 27.5 7 21 7 15 10.5 4.5 16 4.5z',
      'M11.5 14.2c.8-.8 2.2-.8 3 0M17.5 14.2c.8-.8 2.2-.8 3 0',
      'M13.5 20.5c1.5 1.1 3.5 1.1 5 0',
    ],
  },
  mist: {
    tone: 'sky',
    wash: circle(14.5, 22, 6.5),
    line: [
      'M10.5 15.5h8V26a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z',
      'M12 15.5v-3h5v3',
      'M11 12.5V9a1.5 1.5 0 0 1 1.5-1.5H18l2 2.5h-3',
    ],
    dots: 'M23 9h.01M25.5 6.5h.01M25.5 11.5h.01M28 9h.01',
  },
  hands: {
    tone: 'accent',
    wash: circle(18, 19, 8),
    line: [
      'M11.5 27.5V21L7.8 16.4a1.8 1.8 0 0 1 2.7-2.3l2.5 2.6V8a1.6 1.6 0 0 1 3.2 0v7',
      'M16.2 14.5V6a1.6 1.6 0 0 1 3.2 0v8.5',
      'M19.4 14.5V7.8a1.6 1.6 0 0 1 3.2 0v7.2',
      'M22.6 15.5v-3.8a1.6 1.6 0 0 1 3.2 0V19c0 5-3.2 8.5-7.6 8.5h-1.7',
    ],
  },
  jar: {
    tone: 'gold',
    wash: circle(16, 21, 7),
    line: [
      'M8.5 9.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2V13h-15z',
      'M9 13h14v10.5a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4z',
      'M12.5 20.2c1.2-1.2 2.3-1.2 3.5 0s2.3 1.2 3.5 0',
    ],
  },
  sun: {
    tone: 'gold',
    wash: circle(16.5, 16.5, 7.5),
    line: [
      circle(16, 16, 5.5),
      'M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2.1 2.1M22.4 22.4l2.1 2.1M7.5 24.5l2.1-2.1M22.4 9.6l2.1-2.1',
    ],
  },
  lipstick: {
    tone: 'accent',
    wash: circle(16.5, 12, 5.5),
    line: ['M11.5 17h9v10.5h-9z', 'M13 17v-6.5l6-3.5v10', 'M11.5 21h9'],
  },
  rose: {
    tone: 'accent',
    wash: circle(16, 14, 7),
    line: [...petals, circle(16, 14, 2), 'M16 21v7', 'M16 25c-2.5 0-4-1.5-4.5-3.5'],
  },
  leaf: {
    tone: 'sage',
    wash: circle(17, 15, 8),
    line: ['M6.5 25.5C6.5 14 13.5 6.5 25.5 6.5c0 12-7.5 19-19 19z', 'M6.5 25.5L19.5 12.5'],
  },

  // Times of day, for routines.
  sunrise: {
    tone: 'gold',
    wash: circle(16, 20.5, 7),
    line: [
      'M4.5 23h23',
      'M9.5 23a6.5 6.5 0 0 1 13 0',
      'M16 9.5v3.5M8 13.5l2.3 2.3M24 13.5l-2.3 2.3',
      'M10 27h12',
    ],
  },
  moon: {
    tone: 'sky',
    wash: circle(14, 17.5, 8),
    line: ['M23.5 19.5A9.5 9.5 0 0 1 12.5 6.5a9.5 9.5 0 1 0 11 13z', 'M22.5 5v3.5M20.75 6.75h3.5'],
    dots: 'M26.5 12h.01',
  },

  // Stats.
  diya: {
    tone: 'gold',
    wash: circle(16, 12.5, 6.5),
    line: [
      'M6.5 19h19c0 4.2-4.3 7.5-9.5 7.5S6.5 23.2 6.5 19z',
      'M16 5c2.6 3 4.2 5.2 4.2 7.6a4.2 4.2 0 0 1-8.4 0C11.8 10.2 13.4 8 16 5z',
      'M16 10.8c.9 1.1 1.4 1.9 1.4 2.8a1.4 1.4 0 0 1-2.8 0c0-.9.5-1.7 1.4-2.8z',
      'M12 29h8',
    ],
  },

  // The routine editor's sections.
  stopwatch: {
    tone: 'sky',
    wash: circle(17.5, 19.5, 8),
    line: [circle(16, 18, 9.5), 'M16 18v-5', 'M12.5 4.5h7', 'M16 4.5v4', 'M24 9.5l1.8-1.8'],
  },
  bell: {
    tone: 'gold',
    wash: circle(17, 16.5, 7.5),
    line: ['M9 21.5V15a7 7 0 0 1 14 0v6.5l2 2.5H7z', 'M13.5 27a2.6 2.6 0 0 0 5 0', 'M16 5.5V8'],
  },
  calendar: {
    tone: 'accent',
    wash: circle(19.5, 20.5, 6.5),
    line: [
      'M6 9.5A2.5 2.5 0 0 1 8.5 7h15A2.5 2.5 0 0 1 26 9.5v15a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 6 24.5z',
      'M6 13h20',
      'M11 4.5V9M21 4.5V9',
    ],
    dots: 'M11 18h.01M16 18h.01M21 18h.01M11 22.5h.01M16 22.5h.01',
  },
  lotus: {
    tone: 'accent',
    wash: circle(16, 19, 8),
    line: [
      'M16 23.5c-3-3.4-3-8.6 0-12.5 3 3.9 3 9.1 0 12.5z',
      'M14 23.5c-4.4-.3-7.6-3-8.5-7 4.3-.3 7.4 2.4 8.5 7z',
      'M18 23.5c4.4-.3 7.6-3 8.5-7-4.3-.3-7.4 2.4-8.5 7z',
      'M9 27h14',
    ],
  },
} satisfies Record<string, GlyphArt>;

export type GlyphName = keyof typeof glyphArt;
