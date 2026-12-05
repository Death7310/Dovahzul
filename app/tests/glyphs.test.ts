// SPDX-License-Identifier: GPL-3.0-or-later
// Rune component tests.
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { describe, expect, it } from 'vitest';
import { Rune, RuneText } from '../src/glyphs';
import { RUNE_IDS } from '../src/types';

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
  it('marks every rune without a drawing as a stand-in, and says so', async () => {
    const { GLYPHS_READY, GLYPHS_NOTE } = await import('../src/glyphs');
    const html = render(h(Rune, { rune: 'K' }));
    if (GLYPHS_READY) expect(html).not.toContain('data-standin');
    else {
      expect(html).toContain('data-standin');
      expect(GLYPHS_NOTE).toBeTruthy();
    }
  });
});
