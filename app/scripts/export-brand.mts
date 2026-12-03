// Regenerates the static brand exports from the mark's geometry and the outlined wordmark.
// Run from app/: `node scripts/export-brand.mts`. PNGs are drawn by headless Chrome; set CHROME to its
// binary if it is not in the default macOS location. Without Chrome, only the SVGs are written.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { markHeight, wordGlyphs, wordWidth } from '../src/brand/logoPaths.ts';
import { markBox, markSvg } from '../src/brand/markGeometry.ts';

const out = resolve(import.meta.dirname, '../assets/brand');
const cream = '#fbf9f6';
const indigo = '#234386';
const gap = 5;

const mark = markSvg();
const markDoc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${mark.viewBox}" role="img" aria-label="Tvacha"><defs>${mark.defs}</defs>${mark.body}</svg>\n`;

const lockupWidth = markHeight + gap + wordWidth;
const lockupDoc =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lockupWidth} ${markHeight}" role="img" aria-label="Tvacha">` +
  `<defs>${mark.defs}</defs>` +
  `<svg width="${markHeight}" height="${markHeight}" viewBox="${mark.viewBox}">${mark.body}</svg>` +
  `<g fill="${indigo}" transform="translate(${markHeight + gap} 0)">${wordGlyphs.map(d => `<path d="${d}"/>`).join('')}</g>` +
  `</svg>\n`;

writeFileSync(join(out, 'tvacha-mark.svg'), markDoc);
writeFileSync(join(out, 'tvacha-logo.svg'), lockupDoc);
console.log('wrote tvacha-mark.svg, tvacha-logo.svg');

const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chrome)) {
  console.warn('Chrome not found: set CHROME to render the PNG exports.');
  process.exit(0);
}

// A canvas of w x h with the mark centred at `scale` of the shorter side, on an optional background.
const markPage = (w: number, h: number, scale: number, background?: string) => {
  const s = Math.min(w, h) * scale;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">` +
    (background ? `<rect width="100%" height="100%" fill="${background}"/>` : '') +
    `<defs>${mark.defs}</defs>` +
    `<svg x="${(w - s) / 2}" y="${(h - s) / 2}" width="${s}" height="${s}" viewBox="${markBox.x} ${markBox.y} ${markBox.size} ${markBox.size}">${mark.body}</svg></svg>`
  );
};

const pngs: [name: string, w: number, h: number, svg: string][] = [
  // iOS masks the corners itself; the launcher sits on cream paper.
  ['app-icon.png', 1024, 1024, markPage(1024, 1024, 0.74, cream)],
  // Android adaptive foreground: transparent, inside the 66/108 safe circle.
  ['adaptive-icon.png', 1024, 1024, markPage(1024, 1024, 0.52)],
  ['favicon.png', 48, 48, markPage(48, 48, 1)],
  ['tvacha-logo.png', 1200, 340, lockupDoc.replace('<svg ', '<svg width="1200" height="340" ')],
];

const tmp = mkdtempSync(join(tmpdir(), 'tvacha-brand-'));
try {
  for (const [name, w, h, svg] of pngs) {
    const page = join(tmp, `${name}.html`);
    writeFileSync(
      page,
      `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent}svg{display:block}</style>${svg}`,
    );
    execFileSync(
      chrome,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        '--default-background-color=00000000',
        `--window-size=${w},${h}`,
        `--screenshot=${join(out, name)}`,
        `file://${page}`,
      ],
      { stdio: 'ignore' },
    );
    console.log(`wrote ${name}`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
