// SPDX-License-Identifier: GPL-3.0-or-later
// Rune component and drawing tests.
import { readFileSync } from 'node:fs';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { describe, expect, it } from 'vitest';
import { GLYPHS_NOTE, GLYPHS_READY, GLYPHS_SOURCE, Rune, RuneText } from '../src/glyphs';
import glyphs from '../src/glyphs/glyphs.json';
import { markPath, type Mark } from '../src/glyphs/shapes';
import { RUNE_IDS } from '../src/types';

const runes = (glyphs as unknown as { runes: Record<string, Mark[]> }).runes;
const alphabet = JSON.parse(readFileSync(new URL('../../research/data/dragon-alphabet.json', import.meta.url), 'utf8')) as {
  runes: { latin: string; in_main_alphabet_table: boolean }[];
};

describe('Rune', () => {
  it('draws every rune with its Latin letters as the accessible name', () => {
    for (const rune of RUNE_IDS) {
      const html = render(h(Rune, { rune }));
      expect(html, rune).toContain('<svg');
      expect(html, rune).toContain('role="img"');
      expect(html, rune).toContain(`aria-label="${rune.toLowerCase()}"`);
    }
  });
  it('is hidden from assistive technology only when the name is null', () => {
    const html = render(h(Rune, { rune: 'AA', label: null }));
    expect(html).toContain('aria-hidden');
    expect(html).not.toContain('aria-label');
  });
});

describe('RuneText', () => {
  it('carries the Latin letters once, for the whole text', () => {
    const html = render(
      h(RuneText, { tokens: [{ t: 'rune', rune: 'F' }, { t: 'rune', rune: 'U' }, { t: 'rune', rune: 'S' }], label: 'fus' }),
    );
    expect(html).toContain('aria-label="fus"');
    expect(html.match(/aria-label=/g)).toHaveLength(1);
    expect(html.match(/<svg/g)).toHaveLength(3);
  });
});

describe('drawings', () => {
  it('has a drawing for each of the 34 runes in the research alphabet, and no other', () => {
    const fromResearch = alphabet.runes.filter((r) => r.in_main_alphabet_table).map((r) => r.latin.toUpperCase());
    expect(fromResearch).toHaveLength(34);
    expect(Object.keys(runes).sort()).toEqual([...fromResearch].sort());
    expect([...RUNE_IDS].sort()).toEqual([...fromResearch].sort());
  });
  it('is ready, says where the drawings come from, and shows no stand-in', () => {
    expect(GLYPHS_READY).toBe(true);
    expect(GLYPHS_NOTE).toBeNull();
    expect(GLYPHS_SOURCE).toMatch(/measur/);
    for (const rune of RUNE_IDS) expect(render(h(Rune, { rune })), rune).not.toContain('data-standin');
  });
  it('keeps every mark inside the 100 by 100 box and draws it as a closed path', () => {
    for (const [rune, marks] of Object.entries(runes)) {
      expect(marks.length, rune).toBeGreaterThan(0);
      for (const m of marks) {
        const d = markPath(m);
        expect(d, rune).toMatch(/^M[\d. L-]+Z$/);
        for (const n of d.match(/-?\d+(\.\d+)?/g)!.map(Number)) {
          expect(n, `${rune} ${m.k}`).toBeGreaterThanOrEqual(0);
          expect(n, `${rune} ${m.k}`).toBeLessThanOrEqual(100);
        }
      }
    }
  });
  it('gives no two runes the same drawing', () => {
    const seen = new Map<string, string>();
    for (const [rune, marks] of Object.entries(runes)) {
      const d = marks.map(markPath).join('');
      expect(seen.get(d), `${rune} repeats ${seen.get(d)}`).toBeUndefined();
      seen.set(d, rune);
    }
  });
});
