// SPDX-License-Identifier: GPL-3.0-or-later
// Renders the project's 34 runes to one sheet (PNG), optionally beside reference pictures, for checking by eye.
//   node --experimental-strip-types scripts/render-glyph-sheet.ts <out.png> [--glyphs file.json] [--ref <dir with cell-<RUNE>.png>]
// Reference pictures are for measuring and comparing only; they are never put in the repository.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { markPath, type Mark } from '../src/glyphs/shapes.ts';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const out = resolve(args[0] ?? 'glyph-sheet.png');
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const glyphFile = opt('--glyphs') ?? join(here, '../src/glyphs/glyphs.json');
const ref = opt('--ref');
const data = JSON.parse(readFileSync(glyphFile, 'utf8')) as { runes?: Record<string, Mark[]> } & Record<string, unknown>;
const runes = (data.runes ?? data) as Record<string, Mark[]>;
const order = 'A AA AH B D E EI EY F G H I II IR J K L M N O OO P Q R S T U UU UR V W X Y Z'.split(' ');

const cell = (id: string) => {
  const marks = runes[id] ?? [];
  const svg = `<svg viewBox="0 0 100 100" width="110" height="110">${marks.map((m) => `<path d="${markPath(m)}"/>`).join('')}</svg>`;
  const img = ref ? `<img src="${pathToFileURL(join(ref, `cell-${id}.png`)).href}" height="110">` : '';
  return `<div class="c"><b>${id.toLowerCase()}</b><div class="row">${img}${svg}</div></div>`;
};
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:12px;font:14px system-ui;background:#fff}
.g{display:grid;grid-template-columns:repeat(${ref ? 6 : 9},auto);gap:10px}
.c{border:1px solid #ccc;padding:4px}.row{display:flex;gap:6px;align-items:center}
svg{background:#fafafa;outline:1px dashed #ddd}path{fill:#111}</style>
<div class="g">${order.map(cell).join('')}</div>`;
const page = join(dirname(out), 'glyph-sheet.html');
writeFileSync(page, html);
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const p = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: ref ? 1500 : 1300, height: 900 } });
await p.goto(pathToFileURL(page).href);
await p.screenshot({ path: out, fullPage: true });
await browser.close();
console.log(out);
