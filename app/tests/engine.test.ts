// SPDX-License-Identifier: GPL-3.0-or-later
// Engine tests.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { latinToRunes, parseRuneCase, runeCaseToLatin, runesToLatin, units, wordKey } from '../src/engine';
import type { RuneToken } from '../src/types';

const runes = (tokens: RuneToken[]): string =>
  tokens.map((t) => (t.t === 'rune' ? t.rune : t.t === 'break' ? "'" : t.t === 'space' ? '_' : t.t === 'newline' ? '/' : t.text)).join(' ');

describe('wordKey', () => {
  it('follows the one rule', () => {
    expect(wordKey("Thu'um")).toBe("thu'um");
    expect(wordKey('Thu’um')).toBe("thu'um");
    expect(wordKey('DOVahKiiN')).toBe('dovahkiin');
    expect(wordKey('Grah-Zeymahzin')).toBe('grah-zeymahzin');
    expect(wordKey('Quethsegol Ahrol')).toBe('quethsegol-ahrol');
    expect(wordKey('Vo-')).toBe('vo-');
    expect(wordKey('-aan')).toBe('-aan');
    expect(wordKey(' Kel(le) ')).toBe('kelle');
  });
});

describe('units', () => {
  it('agrees with the Python for every dictionary spelling and word-wall word', () => {
    const ref = JSON.parse(readFileSync(new URL('./fixtures/units-reference.json', import.meta.url), 'utf8')) as {
      words: Record<string, [string, string][]>;
    };
    const words = Object.entries(ref.words);
    expect(words.length).toBeGreaterThan(700);
    for (const [word, expected] of words) {
      expect(units(word).map((u) => [u.text, u.cls]), word).toEqual(expected);
    }
  });
});

describe('runes', () => {
  it('writes each of the nine letter pairs as one rune', () => {
    expect(runes(latinToRunes('Dovahkiin'))).toBe('D O V AH K II N');
    expect(runes(latinToRunes('gravuun'))).toBe('G R A V UU N');
  });
  it('writes a break as two separate runes', () => {
    expect(runes(latinToRunes("thu'um"))).toBe("T H U ' U M");
    expect(runes(latinToRunes("zaami'il"))).toBe("Z AA M I ' I L");
  });
  it('keeps what has no rune as written', () => {
    expect(runes(latinToRunes('rek-grohiik, c'))).toBe('R E K - G R O H II K , _ c');
    expect(runes(latinToRunes('zu’u  los\nhet'))).toBe("Z U ' U _ L O S / H E T");
  });
  it('reads runes back to standard spelling', () => {
    for (const word of ["thu'um", 'dovahkiin', "zii'il", 'gravuun', 'fus ro dah']) {
      expect(runesToLatin(latinToRunes(word))).toBe(word);
    }
    expect(runesToLatin([{ t: 'rune', rune: 'T' }, { t: 'rune', rune: 'H' }, { t: 'rune', rune: 'U' }, { t: 'rune', rune: 'U' }, { t: 'rune', rune: 'M' }])).toBe("thu'um");
    expect(runesToLatin([{ t: 'rune', rune: 'T' }, { t: 'rune', rune: 'H' }, { t: 'rune', rune: 'UU' }, { t: 'rune', rune: 'M' }])).toBe('thuum');
  });
  it('reads the rune-case of the wiki rune by rune', () => {
    expect(runes(parseRuneCase('DOVahKiiN'))).toBe('D O V AH K II N');
    expect(runes(parseRuneCase('MAHLaaN REK-GROHiiK'))).toBe('M A H L AA N _ R E K - G R O H II K');
    expect(parseRuneCase('DiR')).toEqual([{ t: 'rune', rune: 'D' }, { t: 'rune', rune: 'I', stray: true }, { t: 'rune', rune: 'R' }]);
    expect(runeCaseToLatin('BRiiNahMaaR')).toBe('briinahmaar');
  });
});
