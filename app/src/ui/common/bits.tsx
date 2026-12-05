// SPDX-License-Identifier: GPL-3.0-or-later
// Small pieces shared by the screens: label badges, credit lines, plain-English sound hints.
import type { DictEntry, Label, LoadedPacks } from '../../types';
import { LABEL_NAMES } from '../../types';
import { GLYPHS_NOTE } from '../../glyphs';

export function LabelBadge({ label }: { label: Label }) {
  return <span class={`badge badge-${label}`}>{LABEL_NAMES[label]}</span>;
}

/** Where the meaning of record comes from, in plain words. */
export function meaningCredit(e: DictEntry): string {
  switch (e.meaningFrom) {
    case 'thuum':
      return "Meaning as quoted in Thuum.org's Dragon Language Dictionary, Fifth Edition.";
    case 'wiki':
      return "Meaning in the words of the Unofficial Elder Scrolls Pages' editors (CC BY-SA 2.5).";
    case 'project':
      return e.label === 'coined'
        ? 'Meaning set by this project when the word was coined.'
        : 'Meaning of record chosen by this project from the sources shown below.';
    default:
      return 'No meaning is recorded.';
  }
}

/** Plain-English hints for the sounds of the reading convention (International Phonetic Alphabet). */
const HINTS: Record<string, string> = {
  ɑ: 'a as in "father"',
  æ: 'a as in "cat"',
  ə: 'a as in "about"',
  ɛ: 'e as in "bed"',
  e: 'e as in "they", short',
  eɪ: 'ay as in "day"',
  aɪ: 'i as in "ride"',
  aʊ: 'ow as in "cow"',
  i: 'ee as in "see"',
  ɪ: 'i as in "sit"',
  o: 'o as in "go"',
  ɔ: 'aw as in "law"',
  u: 'oo as in "moon"',
  ʌ: 'u as in "cup"',
  θ: 'th as in "thin"',
  dʒ: 'j as in "jump"',
  ʃ: 'sh as in "ship"',
  j: 'y as in "yes"',
  ks: 'x as in "box"',
  kw: 'qu as in "quick"',
  g: 'g as in "go"',
  r: 'r, lightly rolled or as in English',
  ir: 'eer as in "deer"',
  ur: 'oor as in "poor"',
};

export function soundHint(ipa: string | null): string | null {
  if (ipa === null || ipa === '') return null;
  return HINTS[ipa] ?? null;
}

/** The notice the app shows while the rune drawings are stand-ins. */
export function GlyphNotice() {
  if (GLYPHS_NOTE === null) return null;
  return (
    <p class="note note-warn" role="note">
      <strong>Rune drawings not finished.</strong> Each rune is shown as a dashed tile with its Latin letters until the
      project's own drawings are made from a reference picture.
    </p>
  );
}

/** True when the game texts are installed and switched on. */
export function gameTextsOn(packs: LoadedPacks, showGame: boolean): boolean {
  return packs.gameTexts !== null && showGame;
}
