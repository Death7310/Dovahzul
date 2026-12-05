// SPDX-License-Identifier: GPL-3.0-or-later
// The 34 runes: the rune, its letters, its sound under the reading convention, and an example word.
import { useMemo } from 'preact/hooks';
import { units } from '../../engine';
import { Rune } from '../../glyphs';
import { useApp } from '../../store';
import type { DictEntry, Dictionary } from '../../types';
import { GlyphNotice, soundHint } from '../common/bits';
import { routeHref } from '../shell/router';

/** The shortest game word whose spelling units include these letters. */
function exampleFor(letters: string, dict: Dictionary): DictEntry | null {
  let best: DictEntry | null = null;
  for (const e of dict.entries) {
    if (e.kind !== 'word' || e.label !== 'game' || e.meaning === null) continue;
    const w = e.key;
    if (!/^[a-z]+$/.test(w) || w.length < 3) continue;
    const us = units(w).map((u) => u.text);
    // ir and ur are runes but not spelling units: look for the letters.
    const has = letters === 'ir' || letters === 'ur' ? w.includes(letters) : us.includes(letters);
    if (has && (best === null || w.length < best.key.length)) best = e;
  }
  return best;
}

export function RuneChartScreen() {
  const { packs, dict } = useApp();
  const rows = useMemo(() => packs.project.runeSounds.map((r) => ({ ...r, example: exampleFor(r.letters, dict) })), [packs, dict]);
  return (
    <section>
      <h1>Runes</h1>
      <p>
        The dragon script has 34 runes: 25 for single letters and nine for pairs of letters. The letter c has no rune.{' '}
        <a href={routeHref({ name: 'convert' })}>Converter</a> · <a href={routeHref({ name: 'practice' })}>Practice</a>
      </p>
      <GlyphNotice />
      <p class="muted">
        Sounds follow this project's reading convention, taken from Thuum.org's Fifth Edition, written in the International Phonetic Alphabet
        with a plain-English hint.
      </p>
      <ul class="rune-chart">
        {rows.map((r) => (
          <li key={r.rune}>
            <span class="rc-rune">
              <Rune rune={r.rune} size="2.6em" />
            </span>
            <span class="rc-letters">{r.letters}</span>
            <span class="rc-sound">
              {r.sound ? <span class="ipa">/{r.sound}/</span> : null}
              {soundHint(r.sound) ? <span class="muted"> {soundHint(r.sound)}</span> : null}
              {r.unstressed ? <span class="muted"> · unstressed /{r.unstressed}/</span> : null}
            </span>
            {r.note ? <span class="rc-note muted">{r.note}</span> : null}
            {r.example ? (
              <span class="rc-example">
                as in <a href={routeHref({ name: 'word', key: r.example.key })}>{r.example.display}</a>
                <span class="muted"> ({r.example.meaning?.split(' | ')[0]})</span>
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      <section>
        <h2>The break: u'u and i'i</h2>
        <p>{packs.project.spelling.apostrophe.inRunes[0]}</p>
        <p class="muted">{packs.project.spelling.apostrophe.inRunes[1]}</p>
      </section>
    </section>
  );
}
