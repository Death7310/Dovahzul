// SPDX-License-Identifier: GPL-3.0-or-later
// The translator: Dragon to English by the analyser, and English to Dragon as a draft by rule that never makes a word.
// Reads public/packs/ as last built: run "npm run packs" first.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { analyseToken, buildDictionary } from '../src/engine';
import { aanOf, buildTranslator, draftDragon, englishLemmas, itsOf, pluralOf, readDragon } from '../src/engine/translate';
import type { GameTextsPack, LoadedPacks, PackManifest, ProjectPack, ThuumPack, WikiPack } from '../src/types';
import { PACK_FILES } from '../src/types';

function read<T>(file: string): T {
  return JSON.parse(readFileSync(new URL(`../public/packs/${file}`, import.meta.url), 'utf8')) as T;
}
const manifest = read<PackManifest>(PACK_FILES.manifest);
const hasGameTexts = manifest.packs.some((p) => p.id === 'game-texts' && p.present);
const packs: LoadedPacks = {
  manifest,
  project: read<ProjectPack>(PACK_FILES.project),
  thuum: read<ThuumPack>(PACK_FILES.thuum),
  wiki: read<WikiPack>(PACK_FILES.wiki),
  gameTexts: hasGameTexts ? read<GameTextsPack>(PACK_FILES['game-texts']) : null,
};
const dict = buildDictionary(packs, { showGame: true, showProject: true });
const tr = buildTranslator(packs, dict);
const draft = (s: string) => draftDragon(s, tr);

describe('Dragon to English', () => {
  it('reads a shout word by word', () => {
    const r = readDragon('Fus Ro Dah', dict);
    expect(r.literal).toEqual(['force balance push']);
    expect(r.unexplained).toEqual([]);
  });

  it('reads the forms the rulings make, and says which words it cannot explain', () => {
    expect(readDragon('Dovahhe los mul', dict).literal[0]).toMatch(/^dragon-s /);
    expect(readDragon("Viingi'i", dict).literal[0]).toMatch(/^wing-/);
    const r = readDragon('xyzzy fus\n\nWil los hi?', dict);
    expect(r.lines).toHaveLength(2);
    expect(r.literal[0]).toBe('[xyzzy?] force');
    expect(r.unexplained).toEqual(['xyzzy']);
  });

  it('keeps names it is given as written', () => {
    const r = readDragon('Alduin los lein', dict, ['Alduin']);
    expect(r.literal[0]).toMatch(/^Alduin /);
    expect(r.unexplained).toEqual([]);
  });
});

describe('the rulings as small functions', () => {
  it('marks the plural by doubling the last letter and adding e, and leaves a final vowel alone (G08)', () => {
    expect(pluralOf('dovah')).toBe('dovahhe');
    expect(pluralOf('grohiik')).toBe('grohiikke');
    expect(pluralOf('joore')).toBe('joore');
  });
  it("writes 'its' as the ending -i'i (G07)", () => {
    expect(itsOf('viing')).toBe("viingi'i");
    expect(itsOf('bormahii')).toBe("bormahii'i");
  });
  it('makes the describing form with -aan and keeps the irregular ones (G09)', () => {
    expect(aanOf('krii')).toBe('kriaan');
    expect(aanOf('mah')).toBe('mahlaan');
    expect(aanOf('vahrii')).toBe('vahriiaan');
  });
  it('finds the plain English word under its endings', () => {
    expect(englishLemmas('wolves')).toContainEqual({ base: 'wolf', infl: 'plural' });
    expect(englishLemmas('fought')).toContainEqual({ base: 'fight', infl: 'past' });
    expect(englishLemmas('stopped')).toContainEqual({ base: 'stop', infl: 'past' });
    expect(englishLemmas('dragons')).toContainEqual({ base: 'dragon', infl: 's' });
  });
});

describe('English to Dragon', () => {
  it.each([
    ['I am the Dragonborn.', "Zu'u los Dovahkiin."],
    ['Where are you?', 'Wil los hi?'],
    ['We did not fight.', 'Mu drey ni krif.'],
    ['Do not fear.', 'Dreh ni faas.'],
    ['Your dragon', 'Hin dovah'],
    ['Dragons are strong.', 'Dovahhe los mul.'],
    ['Its wing', "Viingi'i"],
    ["The dragon's wing", 'Viing do dovah'],
    ['The dragon will fly to the mountain.', 'Dovah fen bo wah strunmah.'],
    ['I have killed the dragon.', "Zu'u lost krii dovah."],
    ['The dragon was killed.', 'Dovah lost kriaan.'],
    ['She is not afraid of death.', 'Rek ni los [afraid] do dinok.'],
    ['Her sister is here.', 'Ek briinah los het.'],
    ['The end of time', 'Dinoksetiid'],
  ])('%s -> %s', (en, dragon) => {
    expect(draft(en).text).toBe(dragon);
  });

  it('never makes a word: what the dictionary lacks is a gap, left out of the clean text', () => {
    const d = draft('The computer is broken.');
    expect(d.text).toBe('[computer] los krent.');
    expect(d.clean).toBe('Los krent.');
    expect(d.gaps).toEqual(['computer']);
    const gap = d.pieces.find((p) => p.kind === 'gap')!;
    expect(gap.out).toBeNull();
    expect(gap.how).toMatch(/does not make words/);
  });

  it('never passes an English word through as dragon language, even after a hyphen', () => {
    const d = draft('Alduin is the World-Eater.');
    expect(d.text).toBe('[Alduin] los Lein [eater].');
    expect(d.gaps).toEqual(['Alduin', 'eater']);
  });

  it('every word in a draft is one the analyser explains', () => {
    const sentences = [
      'Who comes to my dark kingdom?',
      'How did he die?',
      'Why did you do that?',
      'They will be gods.',
      'The wolves were sleeping in the snow.',
      'The time has come.',
      'Fire and ice!',
      'I want to eat.',
      "Don't give up, my friend!",
      ...['I am the Dragonborn.', 'Dragons are strong.', 'Its wing', 'I have killed the dragon.', 'The dragon was killed.'],
    ];
    for (const s of sentences) {
      const d = draft(s);
      for (const p of d.pieces) {
        if (p.out === null || p.kind === 'sep' || p.kind === 'name') continue;
        expect(analyseToken(p.out.toLowerCase(), dict).kind, `${p.out} in "${s}"`).not.toBe('unknown');
      }
      expect(readDragon(d.clean, dict, d.names).unexplained, s).toEqual([]);
    }
  });

  it('keeps a name as written inside a sentence, and at the start only when asked', () => {
    expect(draft('I fought Ulfric.').text).toBe("Zu'u drey krif Ulfric.");
    const start = draft('Ulfric fought in the war.');
    expect(start.gaps).toEqual(['Ulfric']);
    const at = start.pieces.find((p) => p.en === 'Ulfric')!.at;
    const named = draftDragon('Ulfric fought in the war.', tr, { names: new Map([[at, true]]) });
    expect(named.text).toBe('Ulfric drey krif ko kein.');
    expect(named.names).toEqual(['Ulfric']);
    expect(named.gaps).toEqual([]);
  });

  it('explains each piece and names the ruling it follows', () => {
    const d = draft('We did not fight.');
    const drey = d.pieces.find((p) => p.out === 'drey')!;
    expect(drey.rule).toBe('G09-verbs-and-time');
    expect(drey.how).toMatch(/drey \+ verb/);
    const krif = d.pieces.find((p) => p.out === 'krif')!;
    expect(krif.kind).toBe('word');
    expect(krif.how).toMatch(/From the dictionary: Krif/);
  });

  it('lets the reader choose another offered word, and the choice stays on its English word', () => {
    const d = draft('I know her.');
    const her = d.pieces.find((p) => p.en === 'her')!;
    expect(her.out).toBe('rek');
    expect(her.alts).toContain('ek');
    const chosen = draftDragon('I know her.', tr, { choices: new Map([[her.at, 'ek']]) });
    const now = chosen.pieces.find((p) => p.en === 'her')!;
    expect(now.out).toBe('ek');
    expect(now.at).toBe(her.at);
    expect(now.how).toMatch(/^Chosen instead of rek/);
    // A word not offered for that piece is ignored.
    expect(draftDragon('I know her.', tr, { choices: new Map([[her.at, 'dovah']]) }).text).toBe(d.text);
  });

  it('moves ni before is and was (G12)', () => {
    expect(draft('It is not here.').text).toBe('Nii ni los het.');
  });

  it('gives back nothing for nothing', () => {
    const d = draft('   ');
    expect(d.text).toBe('');
    expect(d.pieces).toEqual([]);
  });
});
