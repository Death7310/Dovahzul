// SPDX-License-Identifier: GPL-3.0-or-later
// Data pack tests.
// Reads public/packs/ as last built: run "npm run packs" first.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildDictionary, wordKey } from '../src/engine';
import type { GameTextsPack, LoadedPacks, PackManifest, ProjectPack, ThuumPack, WikiPack } from '../src/types';
import { LABELS, PACK_FILES, PACK_FORMAT, RUNE_IDS } from '../src/types';

function read<T>(file: string): T {
  return JSON.parse(readFileSync(new URL(`../public/packs/${file}`, import.meta.url), 'utf8')) as T;
}

const manifest = read<PackManifest>(PACK_FILES.manifest);
const project = read<ProjectPack>(PACK_FILES.project);
const thuum = read<ThuumPack>(PACK_FILES.thuum);
const wiki = read<WikiPack>(PACK_FILES.wiki);
const hasGameTexts = manifest.packs.some((p) => p.id === 'game-texts' && p.present);
const gameTexts = hasGameTexts ? read<GameTextsPack>(PACK_FILES['game-texts']) : null;
const packs: LoadedPacks = { manifest, project, thuum, wiki, gameTexts };

describe('manifest', () => {
  it('names the four packs in order, each with its credit and terms', () => {
    expect(manifest.format).toBe(PACK_FORMAT);
    expect(manifest.packs.map((p) => p.id)).toEqual(['project', 'thuum', 'wiki', 'game-texts']);
    for (const p of manifest.packs) {
      for (const field of [p.title, p.source, p.credit, p.licence, p.licenceId, p.terms]) expect(field, p.id).not.toBe('');
    }
    expect(Object.keys(manifest.counts.byLabel).sort()).toEqual([...LABELS].sort());
  });
});

describe('keys', () => {
  it('every entry key is the word key of its display spelling, and is unique', () => {
    const seen = new Set<string>();
    for (const e of project.entries) {
      expect(e.key, e.display).toBe(wordKey(e.display));
      expect(seen.has(e.key), e.key).toBe(false);
      seen.add(e.key);
    }
  });
  it('every word of the other packs joins to a project entry', () => {
    const keys = new Set(project.entries.map((e) => e.key));
    for (const w of thuum.words) expect(keys.has(w.key), `thuum ${w.key}`).toBe(true);
    for (const w of wiki.words) expect(keys.has(w.key), `wiki ${w.key}`).toBe(true);
    for (const w of project.coined) expect(keys.has(w.key), `coined ${w.key}`).toBe(true);
  });
});

describe('join', () => {
  it('has one sound row per rune and builds a dictionary under every setting', () => {
    expect(project.runeSounds.map((r) => r.rune)).toEqual([...RUNE_IDS]);
    const all = buildDictionary(packs, { showGame: true, showProject: true });
    expect(all.entries).toHaveLength(project.entries.length);
    const none = buildDictionary(packs, { showGame: false, showProject: false });
    expect(none.entries).toHaveLength(0);
  });
});

const research = (f: string) => JSON.parse(readFileSync(new URL(`../../research/data/${f}`, import.meta.url), 'utf8'));
const status = research('word-status.json');

describe('labels follow the rulings', () => {
  const byKey = new Map(project.entries.map((e) => [e.key, e]));
  it('every row of word-status.json is an entry with its grade as label (or a ruled variant)', () => {
    const variantByRuling = new Set(['bahlaan', 'niid', 'miraad', 'him']);
    for (const row of status.words) {
      const first = wordKey(row.word.split(/,\s*/)[0].replace(/\.\.\.$/, '-').replace(/\([a-z]+\)$/, ''));
      const e = byKey.get(first);
      expect(e, row.word).toBeDefined();
      const want = variantByRuling.has(first) ? 'variant' : row.meaning_grade;
      expect(e?.label, row.word).toBe(want);
    }
  });
  it('the six coined words, the untraced words and the reserved words carry their labels', () => {
    const forge = research('forge-words.json');
    for (const w of forge.words) {
      const e = byKey.get(wordKey(w.word));
      expect(e?.label, w.word).toBe('coined');
      expect(e?.content, w.word).toBe('project');
    }
    const untraced = status.words.filter((w: { meaning_grade: string }) => w.meaning_grade === 'source_untraced');
    expect(untraced).toHaveLength(7);
    for (const w of untraced) expect(byKey.get(wordKey(w.word))?.label, w.word).toBe('source_untraced');
    const reserved = status.words.filter((w: { meaning_grade: string }) => w.meaning_grade === 'reserved');
    expect(reserved).toHaveLength(10);
    for (const w of reserved) {
      const e = byKey.get(wordKey(w.word));
      expect(e?.label, w.word).toBe('reserved');
      expect(e?.meaningFrom, w.word).toBeNull();
    }
  });
  it('every variant points at a standard entry that is not itself a variant', () => {
    for (const e of project.entries.filter((x) => x.kind === 'variant')) {
      const s = byKey.get(e.variantOf ?? '');
      expect(s, e.key).toBeDefined();
      expect(s?.kind, e.key).not.toBe('variant');
    }
  });
  it('the seven dialect rows give two correct spellings of one word, each pointing at the other, with one meaning', () => {
    const t = new Map(thuum.words.map((w) => [w.key, w]));
    const w = new Map(wiki.words.map((x) => [x.key, x]));
    const meaningOf = (k: string) => {
      const e = byKey.get(k)!;
      return e.meaningFrom === 'thuum' ? t.get(k)?.definition : e.meaningFrom === 'wiki' ? w.get(k)?.wording : e.meaning;
    };
    const groups = project.spelling.dialectForms.groups;
    expect(groups.map((g) => g.forms.map((f) => f.key))).toEqual([
      ['daan', 'daanii'], ['hadrim', 'hahdrim'], ['midrot', 'midun'], ['pahklok', 'pahlok'], ['unslaad', 'unahzaal'], ['vahzah', 'vazah'], ['vokri', 'vokrii'],
    ]);
    for (const g of groups) {
      const [a, b] = g.forms.map((f) => f.key) as [string, string];
      for (const [k, other] of [[a, b], [b, a]] as const) {
        const e = byKey.get(k);
        expect(e?.kind, k).toBe('word');
        expect(e?.variantOf, k).toBeNull();
        expect(e?.dialectForms, k).toEqual([other]);
        expect(e?.note, k).toMatch(/^A dialect form/);
      }
      expect(meaningOf(a), g.wikiRow).toBeTruthy();
      expect(meaningOf(a), g.wikiRow).toBe(meaningOf(b));
    }
    expect(project.entries.filter((e) => e.dialectForms).length).toBe(14);
    expect(project.entries.some((e) => /has not ruled/.test(e.note ?? ''))).toBe(false);
  });
  it('keeps the wiki\'s small-print remark out of the meaning of Unslaad', () => {
    expect(wiki.words.find((x) => x.key === 'unslaad')?.wording).toBe('Unending/Ceaseless/Eternal');
    expect(byKey.get('unslaad')?.note).toContain('Unslaad is the more common form');
  });
  it('every meaning of record can be found in the pack it is credited to', () => {
    const t = new Map(thuum.words.map((w) => [w.key, w]));
    const w = new Map(wiki.words.map((x) => [x.key, x]));
    for (const e of project.entries) {
      if (e.meaningFrom === 'thuum') expect(t.get(e.key)?.definition, e.key).toBeTruthy();
      if (e.meaningFrom === 'wiki') expect(w.get(e.key)?.wording, e.key).toBeTruthy();
      if (e.meaningFrom === 'project') expect(e.meaning, e.key).toBeTruthy();
    }
  });
});

describe('kinds of material stay apart', () => {
  it('the game texts pack holds only dragon text, exactly as in the corpus', () => {
    expect(gameTexts?.texts).toHaveLength(64);
    const corpus = research('canon-corpus.json');
    const byId = new Map(corpus.texts.map((t: { id: string }) => [t.id, t]));
    for (const t of gameTexts?.texts ?? []) {
      const src = byId.get(t.id) as { dovahzul: string; english: string; rune_inscription?: string };
      expect(t.runeCase.join('\n'), t.id).toBe((src.rune_inscription ?? src.dovahzul).replace(/\r\n?/g, '\n'));
      const flat = JSON.stringify(t);
      for (const line of src.english.split('\n')) if (line.trim().length > 12) expect(flat.includes(line.trim()), line).toBe(false);
    }
  });
  it('no English translation of a game text appears in the project or Thuum.org packs', () => {
    const p = JSON.stringify(project);
    for (const t of wiki.texts.slice(0, 64)) for (const line of t.translation) if (line.length > 40) expect(p.includes(line), line).toBe(false);
  });
  it('the manifest names the terms of each pack as NOTICE.md does', () => {
    const ids = Object.fromEntries(manifest.packs.map((p) => [p.id, p.licenceId]));
    expect(ids).toEqual({ project: 'CC-BY-NC-SA-4.0', thuum: 'LicenseRef-Thuum-NonCommercial', wiki: 'CC-BY-SA-2.5', 'game-texts': 'LicenseRef-Game-Text' });
  });
});
