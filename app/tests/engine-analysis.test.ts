// SPDX-License-Identifier: GPL-3.0-or-later
// The analyser against the real packs: every word of the 64 inscriptions, and the forms the data explains by rule.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { analyseText, analyseToken, buildDictionary, latinToRunes, parseRuneCase, runeCaseToLatin, runesToLatin, searchDictionary } from '../src/engine';
import type { LoadedPacks } from '../src/types';

const pack = (f: string) => JSON.parse(readFileSync(new URL(`../public/packs/${f}`, import.meta.url), 'utf8'));
const packs: LoadedPacks = {
  manifest: pack('manifest.json'),
  project: pack('project.json'),
  thuum: pack('thuum.json'),
  wiki: pack('wiki.json'),
  gameTexts: pack('game-texts.json'),
};
const dict = buildDictionary(packs, { showGame: true, showProject: true });
const oov = JSON.parse(readFileSync(new URL('../../research/data/corpus-oov.json', import.meta.url), 'utf8'));

describe('the 64 inscriptions', () => {
  const texts = packs.gameTexts!.texts;
  it('are 64, and each reads into runes and back to the same letters', () => {
    expect(texts).toHaveLength(64);
    for (const t of texts) {
      for (const line of t.runeCase) {
        const toks = parseRuneCase(line);
        expect(toks.length).toBeGreaterThan(0);
        expect(runesToLatin(toks).replaceAll("'", '')).toBe(runeCaseToLatin(line).replaceAll("'", ''));
      }
    }
  });
  it('every word gets an analysis; report how many', () => {
    const count = { word: 0, analysed: 0, guess: 0, unknown: 0, tokens: 0 };
    const unexplained = new Set<string>();
    for (const t of texts) {
      for (const line of analyseText(t, dict).lines) {
        for (const seg of line) {
          if (seg.t !== 'word') continue;
          count.tokens += 1;
          const a = seg.analysis;
          expect(a.explanation.length).toBeGreaterThan(10);
          if (a.kind === 'unknown') {
            count.unknown += 1;
            unexplained.add(a.token);
          } else if (a.certainty === 'guess') count.guess += 1;
          else if (a.kind === 'word' || a.kind === 'variant' || a.kind === 'name' || a.kind === 'recorded_form') count.word += 1;
          else count.analysed += 1;
        }
      }
    }
    console.log('inscription words:', JSON.stringify(count), 'unexplained:', [...unexplained].sort().join(' '));
    expect(count.unknown / count.tokens).toBeLessThan(0.1);
  });
});

describe('analysis by rule', () => {
  const a = (t: string) => analyseToken(t, dict);
  it('reads the possessive endings and gives the standard spelling', () => {
    expect(a('bormahii')).toMatchObject({ kind: 'inflected', standard: "bormahi'i" });
    expect(a('zaamiil')).toMatchObject({ kind: 'inflected', standard: "zaami'il" });
    expect(a('briinahii')).toMatchObject({ kind: 'recorded_form', standard: "briinahi'i" });
  });
  it('reads the plural', () => {
    const s = a('sille');
    expect(s.kind).toBe('inflected');
    expect(s.explanation).toMatch(/more than one sil/);
  });
  it('reads a word written without its apostrophe', () => {
    expect(a('thuum')).toMatchObject({ kind: 'variant', standard: "thu'um" });
  });
  it('reads a recorded variant to its standard word', () => {
    expect(a('thurri').entry?.key).toBe('thuri');
    expect(a('nall').entry?.key).toBe('naal');
  });
  it('never invents a meaning for a reserved word', () => {
    expect(a('jaag').explanation).toMatch(/not recorded/);
  });
  it('says plainly when it cannot explain a token', () => {
    const u = a('xqzzt');
    expect(u.kind).toBe('unknown');
    expect(u.explanation).toMatch(/not yet explained/);
  });
  it('does not throw on odd input', () => {
    for (const t of ['', ' ', "'", '-', '--x', 'ÄÖ', '1234', 'a'.repeat(200)]) expect(() => a(t)).not.toThrow();
  });
  it('explains the forms the wiki data explains by documented rules', () => {
    const missed = oov.explained_by_documented_rules.map((x: { token: string }) => x.token).filter((t: string) => a(t).kind === 'unknown');
    console.log('documented-rule forms not explained:', missed.join(' ') || 'none');
    expect(missed.length).toBeLessThanOrEqual(3);
  });
});

describe('runes and search', () => {
  it('writes the break as two separate runes and the long vowel as one', () => {
    expect(latinToRunes("thu'um").filter((x) => x.t === 'rune').map((x) => (x.t === 'rune' ? x.rune : ''))).toEqual(['T', 'H', 'U', 'U', 'M']);
    expect(latinToRunes('tiid').filter((x) => x.t === 'rune').map((x) => (x.t === 'rune' ? x.rune : ''))).toEqual(['T', 'II', 'D']);
    expect(runesToLatin(latinToRunes("bormahi'i"))).toBe("bormahi'i");
  });
  it('finds dovah and dragon', () => {
    expect(searchDictionary(dict, 'dovah')[0]?.entry.key).toBe('dovah');
    expect(searchDictionary(dict, 'dragon').some((h) => h.entry.key === 'dovah')).toBe(true);
  });
  it('hides coined words when the project switch is off, and the rest when the game switch is off', () => {
    const noProject = buildDictionary(packs, { showGame: true, showProject: false });
    expect(noProject.byKey.has('niist')).toBe(false);
    const noGame = buildDictionary(packs, { showGame: false, showProject: true });
    expect(noGame.entries.every((e) => e.label === 'coined')).toBe(true);
  });
});
