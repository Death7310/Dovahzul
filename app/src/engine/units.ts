// SPDX-License-Identifier: GPL-3.0-or-later
// Spelling units: a port of units() in tools/analysis/phonotactics.py, line for line.
// Tested against the Python for every dictionary word (tests/engine.test.ts).
import type { Unit } from '../types';

const SINGLE_VOWELS = 'aeiou';
const VOWEL_DIGRAPHS = ['aa', 'ei', 'ey', 'ii', 'oo', 'uu'];
const DIPHTHONGS = ['au', 'ae'];
const CONS_DIGRAPHS = ['th', 'sh'];

function isVowel(ch: string): boolean {
  return ch.length === 1 && SINGLE_VOWELS.includes(ch);
}

export function units(word: string): Unit[] {
  const w = word.toLowerCase();
  const out: Unit[] = [];
  const n = w.length;
  let i = 0;
  while (i < n) {
    if (w.slice(i, i + 3) === "u'u") {
      out.push({ text: "u'u", cls: 'VV' });
      i += 3;
      continue;
    }
    const two = w.slice(i, i + 2);
    const ch = w.charAt(i);
    const nxt = i + 2 < n ? w.charAt(i + 2) : '';
    if (VOWEL_DIGRAPHS.includes(two) || DIPHTHONGS.includes(two)) {
      out.push({ text: two, cls: 'VV' });
      i += 2;
      continue;
    }
    if (isVowel(ch) && two.slice(1) === 'h') {
      if (nxt === '' || !isVowel(nxt) || ch === 'a') {
        out.push({ text: two, cls: 'Vh' });
        i += 2;
        continue;
      }
    }
    if (CONS_DIGRAPHS.includes(two)) {
      out.push({ text: two, cls: 'C' });
      i += 2;
      continue;
    }
    if (two === 'qu' && isVowel(nxt)) {
      out.push({ text: two, cls: 'C' });
      i += 2;
      continue;
    }
    if (isVowel(ch)) out.push({ text: ch, cls: 'V' });
    else if (ch === "'") out.push({ text: ch, cls: "'" });
    else out.push({ text: ch, cls: 'C' });
    i += 1;
  }
  return out;
}
