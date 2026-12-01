// Native subset of refs/tokens.json; the brand test checks the shared values.
export const colors = {
  'deep-indigo': '#234386',
  'cream-paper': '#fbf9f6',
  'pure-white': '#ffffff',
  'honey-gold': '#ffc400',
  'burnt-orange': '#ed7328',
  'peacock-teal': '#0f8a7d',
  'peacock-blue': '#2d5fc4',
  jade: '#93cfae',
  'mint-sage': '#a2d3a6',
  'sky-blue': '#6aa8dc',
  'warm-sand': '#d2b68c',
} as const;

// Hex to rgba.
export const tint = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
};

export type Theme = {
  canvas: string;
  surface: string;
  ink: string;
  body: string;
  muted: string;
  border: string;
  line: string;
  onInk: string;
  dark: boolean;
  accent: string;
  accentText: string;
  // Cautions and errors keep a warm orange so they never read as the teal accent.
  warn: string;
  gold: string;
  sage: string;
  sky: string;
  sand: string;
  wash: number;
  paper: string;
  scrim: string;
  shadow: string;
  lift: string;
  fill: string;
  band: string;
  deep: string;
};

// Theme colours a section or goal can be drawn in.
export type Accent = 'gold' | 'accent' | 'sage' | 'sky' | 'sand';

export const light: Theme = {
  canvas: colors['cream-paper'],
  surface: colors['pure-white'],
  ink: colors['deep-indigo'],
  body: '#353e4e',
  muted: '#5d6878',
  border: '#8694ac',
  line: '#e6e1d9',
  onInk: colors['pure-white'],
  dark: false,
  accent: colors['peacock-teal'],
  accentText: '#0a6a60',
  warn: colors['burnt-orange'],
  gold: colors['honey-gold'],
  sage: colors.jade,
  sky: colors['sky-blue'],
  sand: colors['warm-sand'],
  wash: 0.32,
  paper: colors['cream-paper'],
  scrim: 'rgba(20,32,60,0.45)',
  shadow: '0px 6px 24px rgba(20,32,60,0.065)',
  lift: '0px 24px 60px rgba(20,32,60,0.16)',
  fill: 'rgba(35,67,134,0.07)',
  // Today's routines band: a deep peacock teal that the gold ribbon rims like a feather.
  band: '#0f7268',
  deep: colors['deep-indigo'],
};

export const dark: Theme = {
  canvas: '#0f1d2c',
  surface: '#1a2d40',
  ink: '#c7dcff',
  body: '#e1e6ec',
  muted: '#a9b5c4',
  border: '#8093ac',
  line: '#2b4256',
  onInk: '#0f1d2c',
  dark: true,
  accent: '#3cc3ae',
  accentText: '#6dd8c6',
  warn: '#f08a4b',
  gold: '#f4c542',
  sage: '#7fc8a4',
  sky: '#7fb5e3',
  sand: '#cdb38c',
  wash: 0.2,
  paper: '#14263a',
  scrim: 'rgba(4,10,20,0.6)',
  shadow: '0px 0px 0px rgba(0,0,0,0)',
  lift: '0px 24px 60px rgba(0,0,0,0.45)',
  fill: 'rgba(199,220,255,0.1)',
  band: '#0b4f4b',
  deep: '#0a1622',
};

// 4-pt spacing grid.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 8, md: 12, lg: 16, card: 24, pill: 32 } as const;

// Widest content column, and the window width from which navigation moves inline.
export const layout = { content: 720, wide: 1100, wideNavigation: 760 } as const;

export const white = '#ffffff';
