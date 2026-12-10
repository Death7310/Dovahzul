// SPDX-License-Identifier: GPL-3.0-or-later
// The translator (ARCHITECTURE.md section 13; docs/decisions-log.md item 27).
// Dragon to English: any text, word by word, through the same analyser as the reader.
// English to Dragon: a draft built by rule from the dictionary and the owner's grammar rulings. It never makes a word:
// an English word the dictionary has no word for is shown as a gap.
import { courseTexts, firstSense, latinLine, wordsOf } from './course';
import { wordKey } from './key';
import type { CourseLine, CourseWord, Dictionary, Label, LoadedPacks, WordKey } from '../types';
import { LABEL_NAMES } from '../types';

/* ---------- Dragon to English ---------- */

export interface DragonReading {
  /** One per line of input that has any text. */
  lines: CourseLine[];
  /** For each line, its words' glosses in order: a literal reading, not a translation. */
  literal: string[];
  /** Words the analyser could not explain, as written, each once. */
  unexplained: string[];
}

function englishOf(w: CourseWord, keep: ReadonlySet<string>): string {
  if (w.analysis.kind === 'unknown') return keep.has(w.latin.toLowerCase()) ? w.written : `[${w.latin}?]`;
  if (w.analysis.kind === 'name' || w.analysis.entry?.kind === 'name') return w.written.charAt(0).toUpperCase() + w.written.slice(1);
  return w.gloss;
}

/** Read dragon-language text in Latin letters, line by line, word by word. `names` are words kept as written (a draft's names). */
export function readDragon(text: string, dict: Dictionary, names: readonly string[] = []): DragonReading {
  const keep = new Set(names.map((n) => n.toLowerCase()));
  const out: DragonReading = { lines: [], literal: [], unexplained: [] };
  text.split(/\r?\n/).forEach((raw, i) => {
    if (!/[A-Za-z]/.test(raw)) return;
    const line = latinLine(`input:${i}`, raw.trim(), '', dict);
    out.lines.push(line);
    out.literal.push(
      line.segments
        .map((s) => (s.t === 'sep' ? s.text : englishOf(s, keep)))
        .join('')
        .replace(/\s+/g, ' ')
        .trim(),
    );
    for (const w of wordsOf(line)) {
      if (w.analysis.kind === 'unknown' && !keep.has(w.latin.toLowerCase()) && !out.unexplained.includes(w.latin)) out.unexplained.push(w.latin);
    }
  });
  return out;
}

/* ---------- English to Dragon: the index ---------- */

interface Candidate {
  key: WordKey;
  score: number;
}

export interface Translator {
  dict: Dictionary;
  /** English phrase (lower case, one to MAX_PHRASE words) -> dictionary words, best first. */
  index: ReadonlyMap<string, readonly Candidate[]>;
}

/** The longest English phrase looked up as one ("end of time", "throat of the world"). */
export const MAX_PHRASE = 4;

/** Game words first, then the printed guide and the project's ratified words, then the rest. Names, variants and reserved words are never offered. */
const LABEL_RANK: Partial<Record<Label, number>> = {
  game: 0,
  guide: 1,
  coined: 1,
  guide_website: 2,
  later_game: 3,
  source_untraced: 3,
  recorded_form: 4,
};

function phrase(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z' -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(to|a|an|the) /, '')
    .trim();
}

/** Build the English index once per dictionary. Words used more often in the game's dragon text rank higher among equals. */
export function buildTranslator(packs: LoadedPacks, dict: Dictionary): Translator {
  const freq = new Map<WordKey, number>();
  if (packs.gameTexts && dict.entries.some((e) => e.content === 'game')) {
    for (const t of courseTexts(packs, dict)) for (const l of t.lines) for (const w of wordsOf(l)) for (const k of w.keys) freq.set(k, (freq.get(k) ?? 0) + 1);
  }
  const best = new Map<string, Map<WordKey, number>>();
  for (const e of dict.entries) {
    if (!e.meaning || (e.kind !== 'word' && e.kind !== 'recorded_form')) continue;
    const rank = LABEL_RANK[e.label];
    if (rank === undefined) continue;
    e.meaning.split(' | ').forEach((sense, si) => {
      const clean = sense.replace(/\([^)]*\)/g, ' ').replace(/[“"][^”"]*[”"]/g, ' ');
      clean.split(/[/,;]| - | = /).forEach((alt, ai) => {
        const p = phrase(alt);
        if (!p || p.split(' ').length > MAX_PHRASE) return;
        const score = rank * 10 + si * 3 + ai * 0.5 - Math.log1p(freq.get(e.key) ?? 0);
        const m = best.get(p) ?? new Map<WordKey, number>();
        if (!m.has(e.key) || score < m.get(e.key)!) m.set(e.key, score);
        best.set(p, m);
      });
    });
  }
  const index = new Map<string, Candidate[]>();
  for (const [p, m] of best) {
    index.set(
      p,
      [...m].map(([key, score]) => ({ key, score })).sort((a, b) => a.score - b.score || (a.key < b.key ? -1 : 1)),
    );
  }
  return { dict, index };
}

/* ---------- English to Dragon: English words ---------- */

type Infl = 's' | 'plural' | 'past' | 'ing' | null;

/** Common irregular past forms and participles -> the plain verb. */
const IRREGULAR_PAST: Record<string, string> = {
  ate: 'eat', eaten: 'eat', became: 'become', began: 'begin', begun: 'begin', bit: 'bite', bitten: 'bite', blew: 'blow', blown: 'blow',
  bore: 'bear', borne: 'bear', broke: 'break', broken: 'break', brought: 'bring', built: 'build', burnt: 'burn', bought: 'buy',
  caught: 'catch', chose: 'choose', chosen: 'choose', came: 'come', dealt: 'deal', dug: 'dig', drew: 'draw', drawn: 'draw',
  drank: 'drink', drunk: 'drink', drove: 'drive', driven: 'drive', fell: 'fall', fallen: 'fall', felt: 'feel', fought: 'fight',
  found: 'find', fled: 'flee', flew: 'fly', flown: 'fly', forgot: 'forget', forgotten: 'forget', forgave: 'forgive',
  forgiven: 'forgive', froze: 'freeze', frozen: 'freeze', gave: 'give', given: 'give', went: 'go', gone: 'go', grew: 'grow',
  grown: 'grow', hung: 'hang', heard: 'hear', hid: 'hide', hidden: 'hide', held: 'hold', kept: 'keep', knew: 'know',
  known: 'know', laid: 'lay', led: 'lead', left: 'leave', lent: 'lend', lay: 'lie', lain: 'lie', lit: 'light', lost: 'lose',
  made: 'make', meant: 'mean', met: 'meet', paid: 'pay', rode: 'ride', ridden: 'ride', rang: 'ring', rose: 'rise', risen: 'rise',
  ran: 'run', said: 'say', saw: 'see', seen: 'see', sought: 'seek', sold: 'sell', sent: 'send', shook: 'shake', shaken: 'shake',
  shone: 'shine', shot: 'shoot', sang: 'sing', sung: 'sing', sank: 'sink', sat: 'sit', slew: 'slay', slain: 'slay', slept: 'sleep',
  spoke: 'speak', spoken: 'speak', spent: 'spend', stood: 'stand', stole: 'steal', stolen: 'steal', struck: 'strike', swore: 'swear',
  sworn: 'swear', took: 'take', taken: 'take', taught: 'teach', tore: 'tear', torn: 'tear', told: 'tell', thought: 'think',
  threw: 'throw', thrown: 'throw', understood: 'understand', woke: 'wake', woken: 'wake', wore: 'wear', worn: 'wear', wept: 'weep',
  won: 'win', wrote: 'write', written: 'write', did: 'do', done: 'do', had: 'have',
};

/** Common irregular plurals -> the singular. */
const IRREGULAR_PLURAL: Record<string, string> = {
  women: 'woman', children: 'child', people: 'person', feet: 'foot', teeth: 'tooth', mice: 'mouse', wolves: 'wolf', lives: 'life',
  knives: 'knife', wives: 'wife', elves: 'elf', dwarves: 'dwarf', thieves: 'thief', leaves: 'leaf', halves: 'half', selves: 'self',
};

/** The plain forms an English word may come from, most likely first, each with what was taken off. */
export function englishLemmas(low: string): { base: string; infl: Infl }[] {
  const out: { base: string; infl: Infl }[] = [];
  const add = (base: string, infl: Infl) => {
    if (base.length >= 2 && !out.some((o) => o.base === base && o.infl === infl)) out.push({ base, infl });
  };
  const undouble = (b: string) => (b.length > 2 && b.at(-1) === b.at(-2) && !/[aeiou]/.test(b.at(-1)!) ? b.slice(0, -1) : null);
  if (IRREGULAR_PAST[low]) add(IRREGULAR_PAST[low]!, 'past');
  if (IRREGULAR_PLURAL[low]) add(IRREGULAR_PLURAL[low]!, 'plural');
  if (low.endsWith('ies') && low.length > 4) add(`${low.slice(0, -3)}y`, 's');
  if (low.endsWith('es') && low.length > 3 && /(s|x|z|ch|sh|o)es$/.test(low)) add(low.slice(0, -2), 's');
  if (low.endsWith('s') && !low.endsWith('ss') && low.length > 3) add(low.slice(0, -1), 's');
  if (low.endsWith('ied') && low.length > 4) add(`${low.slice(0, -3)}y`, 'past');
  if (low.endsWith('ed') && low.length > 3) {
    const b = low.slice(0, -2);
    add(b, 'past');
    add(low.slice(0, -1), 'past');
    const u = undouble(b);
    if (u) add(u, 'past');
  }
  if (low.endsWith('ing') && low.length > 4) {
    const b = low.slice(0, -3);
    add(b, 'ing');
    add(`${b}e`, 'ing');
    const u = undouble(b);
    if (u) add(u, 'ing');
  }
  if (low.endsWith('ily') && low.length > 4) add(`${low.slice(0, -3)}y`, null);
  if (low.endsWith('ly') && low.length > 4) add(low.slice(0, -2), null);
  return out;
}

/* ---------- English to Dragon: the draft ---------- */

export type DraftKind = 'word' | 'grammar' | 'dropped' | 'gap' | 'name' | 'sep';

export interface DraftPiece {
  kind: DraftKind;
  /**
   * The English word it comes from, counted from 0 after contractions are opened. The number to pass in `choices` or
   * `names` to change it; it does not move when a choice is made. Pieces a rule adds share the number of their word.
   */
  at: number;
  /** The English it stands for, as typed; empty for a word a rule adds (drey before a past). */
  en: string;
  /** The dragon-language form; null for a gap or a word left out. */
  out: string | null;
  /** The dictionary word used, or null. */
  key: WordKey | null;
  /** Other dictionary words for the same English, best first; offered in place of the one chosen. */
  alts: WordKey[];
  /** How this piece was made, in one or two plain sentences. */
  how: string;
  /** The grammar ruling applied, if any. */
  rule: string | null;
}

export interface Draft {
  pieces: DraftPiece[];
  /** The draft in Latin letters, sentences capitalised, gaps written [like this]. */
  text: string;
  /** The same without the gaps: what is drawn in runes and read back. */
  clean: string;
  /** The English words that have no dictionary word, each once. */
  gaps: string[];
  /** Words kept as written because they are names, each once. */
  names: string[];
}

export interface DraftOptions {
  /** English word (a piece's `at`) -> the dictionary word to use there instead of the first. */
  choices?: ReadonlyMap<number, WordKey>;
  /**
   * English word (a piece's `at`) -> true to keep it as written as a name, false to show it as a gap. Without an entry,
   * a capitalised word the dictionary lacks is taken as a name inside a sentence and as a gap at its start.
   */
  names?: ReadonlyMap<number, boolean>;
}

interface Tok {
  text: string;
  low: string;
  word: boolean;
  /** "dragon's": the possessor of the next words. */
  poss: boolean;
}

const SUBJECTS = new Set(['i', 'you', 'he', 'she', 'we', 'they']);
const PRONOUNS: Record<string, string> = {
  i: "zu'u", me: "zu'u", myself: "zu'u", we: 'mu', us: 'mu', ourselves: 'mu', you: 'hi', yourself: 'hi', yourselves: 'hi',
  he: 'rok', him: 'rok', himself: 'rok', she: 'rek', herself: 'rek', it: 'nii', they: 'nust', them: 'niin', themselves: 'niin',
  itself: 'nimaar',
};
const POSSESSIVES: Record<string, string> = {
  my: 'dii', mine: 'dii', your: 'hin', yours: 'hin', his: 'ok', hers: 'ek', our: 'un', ours: 'un', their: 'niist', theirs: 'niist',
};
const QUESTION_WORDS: Record<string, string> = { what: 'waar', where: 'wil', why: 'wul', how: 'wed', who: 'wo', whose: 'wen' };
const ARTICLES = new Set(['the', 'a', 'an']);
const FUNCTION = new Set([
  ...ARTICLES, ...Object.keys(PRONOUNS), ...Object.keys(POSSESSIVES), 'its', 'her', 'of', 'to', 'in', 'on', 'at', 'by', 'for', 'with',
  'from', 'and', 'or', 'but', 'if', 'so', 'that', 'this', 'because', 'is', 'are', 'am', 'was', 'were', 'be', 'been', 'being', 'do',
  'does', 'did', 'have', 'has', 'had', 'will', 'shall', 'would', 'can', 'could', 'may', 'might', 'must', 'should', 'not', 'no',
  ...Object.keys(QUESTION_WORDS), 'when',
]);
const COPULAS = new Set(['los', 'lost', 'kos']);
const AAN_IRREGULAR: Record<string, string> = { krii: 'kriaan', mah: 'mahlaan' };

/** Cut English into words and punctuation, opening contractions ("don't" -> do not) and marking possessives ("dragon's"). */
function tokens(text: string): Tok[] {
  const out: Tok[] = [];
  const push = (t: string, word = true, poss = false) => out.push({ text: t, low: t.toLowerCase(), word, poss });
  // "World-Eater" -> World eater: the parts are words, and a part after a hyphen is never taken as a name.
  const plain = text.replace(/[’‘]/g, "'").replace(/([A-Za-z])-([A-Za-z]+)/g, (_, a: string, b: string) => `${a} ${b.toLowerCase()}`);
  for (const m of plain.matchAll(/[A-Za-z]+(?:'[A-Za-z]+)*|[0-9]+|[^\sA-Za-z0-9]/g)) {
    const t = m[0];
    const low = t.toLowerCase();
    if (!/[A-Za-z]/.test(t)) {
      push(t, /[0-9]/.test(t));
      continue;
    }
    if (low === 'cannot') {
      push(t.slice(0, 3));
      push('not');
      continue;
    }
    const nt = /^(.*)n't$/.exec(low);
    if (nt) {
      const base = ({ wo: 'will', ca: 'can', sha: 'shall', ai: 'is' } as Record<string, string>)[nt[1]!] ?? nt[1]!;
      push(base);
      push('not');
      continue;
    }
    const c = /^(.*)'(m|re|ve|ll|d|s)$/.exec(low);
    if (c) {
      const [, base, end] = c as unknown as [string, string, string];
      const original = t.slice(0, base.length);
      if (end === 's') {
        if (base === 'let') {
          push('let');
          push('us');
        } else if (['it', 'he', 'she', 'that', 'what', 'who', 'where', 'there', 'here', 'how', 'when', 'why', 'this'].includes(base)) {
          push(original);
          push('is');
        } else push(original, true, true);
        continue;
      }
      push(original);
      push(({ m: 'am', re: 'are', ve: 'have', ll: 'will', d: 'would' } as Record<string, string>)[end]!);
      continue;
    }
    push(t);
  }
  // "the dragon's wing" -> "the wing of dragon": 'of' between two nouns is do (ruling G07-possession).
  for (let i = 0; i < out.length; i += 1) {
    const t = out[i]!;
    if (!t.poss) continue;
    t.poss = false;
    let j = i + 1;
    while (j < out.length && j - i <= 3 && out[j]!.word && !FUNCTION.has(out[j]!.low)) j += 1;
    if (j === i + 1) continue;
    const head = out.slice(i + 1, j);
    out.splice(i, j - i, ...head, { text: 'of', low: 'of', word: true, poss: false }, t);
    i = j;
  }
  return out;
}

/** The plural by ruling G08: double the last letter and add e; a word ending in a vowel stays as it is. */
export function pluralOf(form: string): string {
  if (/[aeiouy]$/.test(form)) return form;
  return `${form}${form.at(-1)}e`;
}

/** 'Its' by ruling G07: the ending -i'i; a word ending in ii takes only the stop and the last i. */
export function itsOf(form: string): string {
  return form.endsWith('ii') ? `${form}'i` : `${form}i'i`;
}

/** The describing form by ruling G09: add -aan; the game's irregular forms are kept. */
export function aanOf(form: string): string {
  return AAN_IRREGULAR[form] ?? `${form}aan`;
}

/** English to Dragon: a draft by rule, never with a made word. See DraftOptions for the reader's changes. */
export function draftDragon(text: string, tr: Translator, opts: DraftOptions = {}): Draft {
  const { dict, index } = tr;
  const choices = opts.choices ?? new Map<number, WordKey>();
  const toks = tokens(text);
  const pieces: DraftPiece[] = [];
  const gaps: string[] = [];
  const names: string[] = [];
  /** The English word being turned: every piece made from it carries this number. */
  let at = 0;
  const has = (form: string) => dict.byKey.has(wordKey(form));
  const entryOf = (k: WordKey) => dict.byKey.get(k)!;
  const lastOut = () => {
    for (let k = pieces.length - 1; k >= 0; k -= 1) {
      const p = pieces[k]!;
      if (p.kind === 'sep') return null;
      if (p.out !== null) return p;
    }
    return null;
  };
  let sentenceStart = true;
  let question = false;
  let pendingIts = false;
  let perfect = false;
  const sentenceIsQuestion = (from: number) => {
    for (let k = from; k < toks.length; k += 1) if (!toks[k]!.word && /[.!?]/.test(toks[k]!.text)) return toks[k]!.text === '?';
    return false;
  };
  /** Exact English first; with `lemmaFirst`, the plain form first ("have killed": kill, not the word for "killed"). */
  const lookup = (low: string, lemmaFirst = false): { cands: readonly Candidate[]; infl: Infl } | null => {
    const exact = index.get(low);
    if (exact && !lemmaFirst) return { cands: exact, infl: null };
    for (const l of englishLemmas(low)) {
      const c = index.get(l.base);
      if (c && (!lemmaFirst || entryOf(c[0]!.key).wordClass === 'verb')) return { cands: c, infl: l.infl };
    }
    return exact ? { cands: exact, infl: null } : null;
  };
  const isVerb = (t: Tok | undefined) => {
    if (!t?.word) return false;
    const r = lookup(t.low);
    return !!r && entryOf(r.cands[0]!.key).wordClass === 'verb';
  };
  const isContent = (t: Tok | undefined) => !!t && t.word && !FUNCTION.has(t.low);
  const isIng = (t: Tok | undefined) => !!t && t.word && t.low.endsWith('ing') && t.low.length > 4 && !index.has(t.low);
  const isParticiple = (t: Tok | undefined) => !!t && t.word && (/(ed|en)$/.test(t.low) || IRREGULAR_PAST[t.low] !== undefined);
  const after = (i: number) => (toks[i + 1]?.low === 'not' ? toks[i + 2] : toks[i + 1]);

  /** A word set by a ruling; a gap if the content that holds it is switched off. */
  const ruled = (en: string, form: string, how: string, rule: string, alts: WordKey[] = []) => {
    const offered = [form, ...alts].map(wordKey).filter((k) => dict.byKey.has(k));
    const chosen = choices.get(at);
    const pick = chosen !== undefined && offered.includes(chosen) ? chosen : wordKey(form);
    if (!dict.byKey.has(pick)) {
      pieces.push({ kind: 'gap', at, en, out: null, key: null, alts: [], how: `The ruled word ${form} is switched off in Settings.`, rule });
      if (en && !gaps.includes(en)) gaps.push(en);
      return;
    }
    const e = entryOf(pick);
    pieces.push({
      kind: 'grammar',
      at,
      en,
      out: e.display.toLowerCase(),
      key: pick,
      alts: offered.filter((k) => k !== pick),
      how: pick === wordKey(form) ? how : `Chosen instead of ${form}: ${e.display}, "${firstSense(e.meaning)}". ${how}`,
      rule,
    });
  };
  const dropped = (en: string, how: string, rule: string) => pieces.push({ kind: 'dropped', at, en, out: null, key: null, alts: [], how, rule });
  /** A word used as a proper noun inside a sentence keeps its capital: "the Dragonborn" -> Dovahkiin. */
  const proper = (form: string, en: string, first: boolean) => (!first && /^[A-Z]/.test(en) ? form.charAt(0).toUpperCase() + form.slice(1) : form);

  for (let i = 0; i < toks.length; i += 1) {
    const t = toks[i]!;
    const next = toks[i + 1];
    at = i;
    if (!t.word) {
      pieces.push({ kind: 'sep', at, en: t.text, out: t.text, key: null, alts: [], how: '', rule: null });
      if (/[.!?]/.test(t.text)) {
        sentenceStart = true;
        perfect = false;
      }
      continue;
    }
    if (sentenceStart) question = sentenceIsQuestion(i);
    const first = sentenceStart;
    sentenceStart = false;
    const low = t.low;

    // Phrases of two words or more first: "end of time", "do not wait".
    let matched = false;
    if (!ARTICLES.has(low)) {
      for (let n = Math.min(MAX_PHRASE, toks.length - i); n >= 2 && !matched; n -= 1) {
        const span = toks.slice(i, i + n);
        if (!span.every((s) => s.word)) continue;
        const p = phrase(span.map((s) => s.low).join(' '));
        // A phrase that lost a word ("to fly" -> fly) is not a phrase of n words: leave it to the rules.
        if (p.split(' ').length !== n) continue;
        const cands = index.get(p);
        if (!cands) continue;
        const key = choices.has(at) && cands.some((c) => c.key === choices.get(at)) ? choices.get(at)! : cands[0]!.key;
        const e = entryOf(key);
        pieces.push({
          kind: 'word',
          at,
          en: span.map((s) => s.text).join(' '),
          out: proper(e.display.toLowerCase(), t.text, first),
          key,
          alts: cands.map((c) => c.key).filter((k) => k !== key).slice(0, 5),
          how: `From the dictionary: ${e.display}, "${firstSense(e.meaning)}" (${LABEL_NAMES[e.label]}).`,
          rule: null,
        });
        i += n - 1;
        matched = true;
      }
    }
    if (matched) continue;

    if (ARTICLES.has(low)) {
      dropped(t.text, 'Left out: "the" and "a" are optional and usually left out (ruling G14). Fin or aan may be used when wanted.', 'G14-articles');
      continue;
    }
    if (low === 'its') {
      pendingIts = true;
      dropped(t.text, '"Its" is the ending -i\'i on the word it belongs to; there is no separate word (ruling G07).', 'G07-possession');
      continue;
    }
    if (low === 'her') {
      if (isContent(next)) ruled(t.text, 'ek', '"Her" before a noun: the separate word ek (ruling G07). The ending -i\'i on the noun is also correct.', 'G07-possession', ['rek']);
      else ruled(t.text, 'rek', '"Her" as a person: rek, one form for "she" and "her" (ruling G06).', 'G06-pronouns', ['ek']);
      continue;
    }
    if (POSSESSIVES[low]) {
      ruled(t.text, POSSESSIVES[low]!, `"${low}": the separate word before the noun (ruling G07). An ending on the noun is also correct.`, 'G07-possession');
      continue;
    }
    if (PRONOUNS[low]) {
      const reflexive = low.endsWith('self') || low.endsWith('selves');
      ruled(
        t.text,
        PRONOUNS[low]!,
        low === 'itself'
          ? 'Nimaar is kept for "itself" (ruling G06).'
          : reflexive
            ? 'A reflexive uses the plain pronoun (ruling G06).'
            : 'One form serves as subject and object (ruling G06).',
        'G06-pronouns',
      );
      continue;
    }
    if (low === 'of') {
      // Se is not offered: it joins the parts of a compound word ("dinok-se-tiid"), never two separate words (ruling G07).
      ruled(t.text, 'do', '"Of" between two nouns is do (ruling G07). Se is used only inside a compound word.', 'G07-possession');
      continue;
    }
    if (low === 'not') {
      ruled(t.text, 'ni', 'Ni is "not". It goes before the verb, or after drey, dreh or fen (ruling G12).', 'G12-negation');
      continue;
    }
    if (low === 'no') {
      ruled(t.text, 'nid', 'Nid is "no" or "none" (ruling G12).', 'G12-negation');
      continue;
    }
    if (low === 'will' || low === 'shall') {
      const form = low === 'will' ? 'fen' : 'fent';
      ruled(t.text, form, low === 'will' ? 'The future: fen + verb (ruling G09). Marking time is optional.' : 'The solemn "shall": fent + verb (ruling G09).', 'G09-verbs-and-time');
      continue;
    }
    if (low === 'be') {
      ruled(t.text, 'kos', 'Kos is "be", used after fen and fent (ruling G09).', 'G09-verbs-and-time');
      continue;
    }
    if (low === 'did') {
      if (next?.low === 'not' || SUBJECTS.has(next?.low ?? '') || isVerb(next)) {
        ruled(t.text, 'drey', 'The past: drey + verb (ruling G09).', 'G09-verbs-and-time');
      } else {
        ruled('', 'drey', 'The past: drey + verb (ruling G09).', 'G09-verbs-and-time');
        ruled(t.text, 'dreh', 'Dreh is "do" (ruling G09: a verb has one form).', 'G09-verbs-and-time');
      }
      continue;
    }
    if (low === 'do' || low === 'does') {
      if (first && next?.low === 'not') ruled(t.text, 'dreh', 'A command not to do something: dreh ni + verb, or the verb + ni (ruling G20).', 'G20-commands');
      else if (next?.low === 'not' || SUBJECTS.has(next?.low ?? '')) dropped(t.text, 'Left out: "do" as a helper. A verb has one form (ruling G09).', 'G09-verbs-and-time');
      else ruled(t.text, 'dreh', 'Dreh is "do" (ruling G09: a verb has one form).', 'G09-verbs-and-time');
      continue;
    }
    if (low === 'have' || low === 'has' || low === 'had') {
      const n2 = after(i);
      perfect = isParticiple(n2) || n2?.low === 'been';
      ruled(t.text, 'lost', perfect ? '"Have done": lost + verb (ruling G09); the verb with -aan is also correct.' : 'Lost is "have" and "was" (ruling G09).', 'G09-verbs-and-time');
      continue;
    }
    if (low === 'been') {
      if (perfect) dropped(t.text, 'Left out: lost already says "have been" (ruling G09).', 'G09-verbs-and-time');
      else ruled(t.text, 'kos', 'Kos is "be" (ruling G09).', 'G09-verbs-and-time');
      continue;
    }
    if (low === 'is' || low === 'are' || low === 'am') {
      if (isIng(after(i))) dropped(t.text, 'Left out: the plain verb can mean something going on now (ruling G09).', 'G09-verbs-and-time');
      else ruled(t.text, 'los', 'Los is "is" and "are"; it may be left out where the meaning is clear (ruling G09).', 'G09-verbs-and-time');
      continue;
    }
    if (low === 'was' || low === 'were') {
      if (isIng(after(i))) ruled(t.text, 'drey', 'The past: drey + verb (ruling G09).', 'G09-verbs-and-time');
      else ruled(t.text, 'lost', 'Lost is "was" (ruling G09).', 'G09-verbs-and-time');
      continue;
    }
    if (low === 'to' && next?.word) {
      ruled(t.text, 'wah', isVerb(next) ? '"To" before a verb is wah + verb (ruling G09).' : 'Wah is "to" or "toward".', 'G09-verbs-and-time');
      continue;
    }
    if (low === 'when') {
      if (first && question) ruled(t.text, 'wuz', 'Wuz is the question word "when" (log item 11b).', 'G11-question-order', ['fod', 'rul']);
      else ruled(t.text, 'fod', 'Fod is "when" joining two parts of a sentence; wuz is for questions (log item 11b).', 'G11-question-order', ['rul', 'wuz']);
      continue;
    }
    if (QUESTION_WORDS[low]) {
      ruled(t.text, QUESTION_WORDS[low]!, `The question word for "${low}" (log item 11b). A question may also be asked by word order or tone (ruling G11).`, 'G11-question-order');
      continue;
    }
    const name = dict.byKey.get(wordKey(t.text));
    if (name && name.kind === 'name') {
      pieces.push({ kind: 'name', at, en: t.text, out: name.display, key: name.key, alts: [], how: `${name.display}: a name in the dictionary, "${firstSense(name.meaning)}".`, rule: null });
      continue;
    }

    const found = /[A-Za-z]/.test(t.text) ? lookup(low, perfect && isParticiple(t)) : null;
    if (found) {
      const key = choices.has(at) && found.cands.some((c) => c.key === choices.get(at)) ? choices.get(at)! : found.cands[0]!.key;
      const e = entryOf(key);
      const cls = e.wordClass;
      let form = proper(e.display.toLowerCase(), t.text, first);
      const notes: string[] = [];
      let rule: string | null = null;
      let addDrey = false;
      const infl: Infl = found.infl === 's' ? (cls === 'verb' ? null : cls === 'noun' || cls === null ? 'plural' : null) : found.infl;
      if (found.infl === 's' && cls === 'verb') notes.push('A verb has one form (ruling G09).');
      if (infl === 'plural' && cls !== 'verb' && cls !== 'adjective') {
        const pl = pluralOf(form);
        notes.push(pl === form ? 'Plural: a word ending in a vowel stays as it is (ruling G08).' : `Plural marked: ${form} → ${pl} (ruling G08; marking it is optional).`);
        form = pl;
        rule = 'G08-plural';
      }
      if (infl === 'past' && (cls === 'verb' || cls === null)) {
        const prev = lastOut();
        const describing = (prev && COPULAS.has(prev.out ?? '')) || ((pieces.at(-1)?.kind === 'dropped' || pieces.at(-1)?.rule === 'G07-possession') && isContent(next));
        if (perfect) notes.push(`After lost the verb stays plain (ruling G09); ${aanOf(form)} alone is also correct.`);
        else if (describing) {
          const a = aanOf(form);
          notes.push(`Describing form: ${form} → ${a} (ruling G09).`);
          form = a;
        } else addDrey = true;
        rule = 'G09-verbs-and-time';
      }
      if (infl === 'ing') notes.push('The plain verb can mean something going on (ruling G09).');
      if (pendingIts && cls !== 'adjective') {
        const its = itsOf(form);
        notes.push(`"Its": ${form} → ${its} (ruling G07).`);
        form = its;
        rule = 'G07-possessive-endings';
        pendingIts = false;
      }
      if (infl === 'past') perfect = false;
      if (addDrey) ruled('', 'drey', 'The past: drey + verb (ruling G09). Marking time is optional.', 'G09-verbs-and-time');
      pieces.push({
        kind: 'word',
        at,
        en: t.text,
        out: form,
        key,
        alts: found.cands.map((c) => c.key).filter((k) => k !== key).slice(0, 5),
        how: [`From the dictionary: ${e.display}, "${firstSense(e.meaning)}" (${LABEL_NAMES[e.label]}).`, ...notes].join(' '),
        rule,
      });
      continue;
    }
    const asName = opts.names?.get(at) ?? (/^[A-Z]/.test(t.text) && !first);
    if (asName && /[A-Za-z]/.test(t.text)) {
      pieces.push({
        kind: 'name',
        at,
        en: t.text,
        out: t.text,
        key: null,
        alts: [],
        how: 'Kept as written as a name. The dictionary has no word for it, and names are not translated.',
        rule: null,
      });
      if (!names.includes(t.text)) names.push(t.text);
      continue;
    }
    pieces.push({
      kind: 'gap',
      at,
      en: t.text,
      out: null,
      key: null,
      alts: [],
      how: `The dictionary has no word for "${t.text}". The translator does not make words: a new word starts from a sentence it is needed for, and only the owner ratifies it (log items 14 and 27).`,
      rule: null,
    });
    if (!gaps.includes(t.text)) gaps.push(t.text);
  }

  // Ni before the verb (ruling G12): "is not" -> ni los. After drey, dreh, fen and fent it stays where it is.
  for (let k = 1; k < pieces.length; k += 1) {
    const p = pieces[k]!;
    if (p.out !== 'ni') continue;
    let j = k - 1;
    while (j >= 0 && pieces[j]!.out === null && pieces[j]!.kind !== 'sep') j -= 1;
    const prev = pieces[j];
    if (prev && COPULAS.has(prev.out ?? '')) {
      pieces[j] = p;
      pieces[k] = prev;
    }
  }

  // Write it out: words with spaces, punctuation attached, each sentence with a capital.
  const write = (withGaps: boolean) => {
    let s = '';
    let cap = true;
    for (const p of pieces) {
      if (p.kind === 'sep') {
        if (/[.!?]/.test(p.en)) cap = true;
        s = s.replace(/\s+$/, '') + (/[-(]/.test(p.en) ? ` ${p.en}` : p.en) + ' ';
        continue;
      }
      let w = p.out;
      if (w === null) {
        if (!withGaps || p.kind !== 'gap') continue;
        w = `[${p.en}]`;
      }
      if (cap && p.kind !== 'name') w = w.charAt(0).toUpperCase() + w.slice(1);
      cap = false;
      s += `${w} `;
    }
    return s.replace(/\s+/g, ' ').replace(/\s+([,.!?;:])/g, '$1').trim();
  };
  return { pieces, text: write(true), clean: write(false), gaps, names };
}
