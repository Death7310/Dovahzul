// SPDX-License-Identifier: GPL-3.0-or-later
// The six claw marks the runes are made of, drawn by this project as SVG paths in a 100 by 100 box.
// Each rune in glyphs.json is a list of marks with their positions. No font or outline data is used.
// Self-contained (no imports), so that scripts/render-glyph-sheet.ts can load it directly.

/** A long scratch rising to the right: thin at its lower-left start, thick and pointed at its upper-right end. */
export interface Slash { k: 'slash'; x0: number; y0: number; x1: number; y1: number }
/** A scratch falling to the right: hooked and thick at its upper-left start, thin at its lower-right end. */
export interface Fall { k: 'fall'; x0: number; y0: number; x1: number; y1: number }
/** An upright scratch with a flat head (x0 to x1) sticking out to the left, its stem tapering to a point at y1 under the head's right end. 'tick' is the small one. */
export interface Nail { k: 'nail' | 'tick'; x0: number; x1: number; y0: number; y1: number }
/** An upright scratch standing on a foot: pointed at the top (y0), its foot (x0 to x1) sticking out to the left at the bottom. */
export interface Foot { k: 'foot'; x0: number; x1: number; y0: number; y1: number }
/** A level scratch: 'bar' is thin at the left and thick at the right; 'rbar' the other way round. */
export interface Bar { k: 'bar' | 'rbar'; x0: number; x1: number; y: number; y0: number; y1: number }
/** The dewclaw's dot: a small diamond. */
export interface Dot { k: 'dot'; c: [number, number] }

export type Mark = Slash | Fall | Nail | Foot | Bar | Dot;

type P = [number, number];
const f = (n: number) => (Math.round(n * 10) / 10).toString();
const path = (pts: P[]) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;

/** A tapering scratch from a thin start s to a pointed end e, with the small step a claw leaves halfway. */
function scratch(s: P, e: P, side: 1 | -1, thick: number): P[] {
  const dx = e[0] - s[0];
  const dy = e[1] - s[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  // Normal on the chosen side.
  const nx = uy * side;
  const ny = -ux * side;
  const at = (t: number, off: number): P => [s[0] + ux * len * t + nx * off, s[1] + uy * len * t + ny * off];
  return [
    s,
    at(0.5, 1.2),
    at(0.56, 2.6),
    at(0.62, 1.6),
    e,
    at(0.9, -thick),
    at(0.72, -thick * 0.55),
    at(0.45, -1.6),
  ];
}

export function markPath(m: Mark): string {
  switch (m.k) {
    case 'slash':
      return path(scratch([m.x0, m.y0], [m.x1, m.y1], 1, 9));
    case 'fall':
      return path(scratch([m.x1, m.y1], [m.x0, m.y0], -1, 8));
    case 'nail':
    case 'tick': {
      // The head sticks out to the left; the stem's right edge runs straight down from the head's right end.
      const w = m.x1 - m.x0;
      const h = m.y1 - m.y0;
      const small = m.k === 'tick';
      const cap = small ? Math.min(5, h * 0.4) : Math.min(4.2, h * 0.22);
      const sw = small ? Math.min(w * 0.5, 5.5) : Math.min(w * 0.68, 7.5);
      const px = m.x1 - sw * 0.5;
      return path([
        [m.x0, m.y0],
        [m.x1, m.y0],
        [m.x1, m.y0 + cap * 0.6],
        [px + 0.6, m.y1],
        [px - 0.6, m.y1],
        [m.x1 - sw, m.y0 + cap],
        [m.x0 + 1, m.y0 + cap * 0.9],
        [m.x0, m.y0 + cap * 0.5],
      ]);
    }
    case 'foot': {
      // Pointed at the top; the right edge runs straight down; the foot sticks out to the left.
      const w = m.x1 - m.x0;
      const h = m.y1 - m.y0;
      const ft = Math.min(4.2, h * 0.22);
      const sw = Math.min(w * 0.6, 7);
      const px = m.x1 - sw * 0.5;
      return path([
        [px - 0.6, m.y0],
        [px + 0.6, m.y0],
        [m.x1, m.y1 - ft * 0.6],
        [m.x1, m.y1],
        [m.x0, m.y1],
        [m.x0 + 1, m.y1 - ft * 0.9],
        [m.x1 - sw, m.y1 - ft],
      ]);
    }
    case 'bar':
    case 'rbar': {
      const thick = m.y1 - m.y0;
      const pts: P[] = [
        [m.x0, m.y],
        [m.x1 - 1.5, m.y0],
        [m.x1, m.y0 + 0.6],
        [m.x1, m.y1],
        [m.x1 - thick * 0.45, m.y1 - thick * 0.3],
        [m.x0 + (m.x1 - m.x0) * 0.3, m.y + 1.1],
      ];
      // rbar: the same mark mirrored left to right.
      return path(m.k === 'bar' ? pts : pts.map(([x, y]) => [m.x0 + m.x1 - x, y] as P));
    }
    case 'dot': {
      const [x, y] = m.c;
      return path([
        [x, y - 7],
        [x + 8, y],
        [x, y + 7],
        [x - 8, y],
      ]);
    }
  }
}
