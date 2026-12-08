// SPDX-License-Identifier: GPL-3.0-or-later
// The course (ARCHITECTURE.md section 12): built from the packs, the same every time, nothing invented.
//
// Unit 1 teaches the runes in small groups, commonest first, each group with real words that can be read with the runes
// met so far (letters to sounds first: Taylor, Davis and Rastle 2017). Every later lesson takes real lines from the games
// (shouts, lines spoken by dragons, and the word walls line by line) in the order that brings in the fewest and the most
// useful new words: a new word costs less the more often it occurs, so common words come first (Nation's frequency
// principle), and a line is read once nearly all of its words are known. Nothing here invents a sentence or a meaning.
import type {
  Analysis,
  Course,
  CourseLesson,
  CourseLine,
  CourseSegment,
  CourseText,
  CourseUnit,
  CourseWord,
  CourseWordCard,
  Dictionary,
  LessonReading,
  LoadedPacks,
  RuneId,
  RuneToken,
  TextId,
  WordKey,
} from '../types';
import { RUNE_IDS } from '../types';
import { analyseText, analyseToken } from './analyse';
import { wordKey } from './key';
import { latinToRunes } from './runes';

/** The order runes are taught in: the commonest in inscriptions first (the same as rune practice). */
export const RUNE_ORDER: readonly RuneId[] = (() => {
  const first: RuneId[] = ['O', 'N', 'R', 'K', 'L', 'AH', 'D', 'AA', 'S', 'U'];
  return [...first, ...RUNE_IDS.filter((r) => !first.includes(r))];
})();
export const RUNE_GROUP = 5;
/** New words per lesson: at most this many, unless one line alone brings more (then up to HARD_NEW). */
export const MAX_NEW = 6;
export const HARD_NEW = 9;
/** Lines read per lesson, and of those at most this many bring no new word. */
export const MAX_LINES = 6;
export const MAX_REVIEW_READINGS = 2;
/** Lines of a word wall per lesson, and new words kept free for spoken lines in a lesson that reads a wall. */
export const WALL_LINES = 3;
export const SPOKEN_ROOM = 2;
export const LESSONS_PER_UNIT = 8;
/** The text the first text lesson opens with, where present: the shout most learners know already. */
export const OPENING_TEXT = 'shout-unrelenting-force';
/** Words with at most this many runes are given as decodable words in the rune lessons, at most WORDS_PER_RUNE_LESSON each. */
const WORDS_PER_RUNE_LESSON = 4;

/* ---------- glosses ---------- */

const PROPER = new Map([
  ['elder scroll', 'Elder Scroll'],
  ['i', 'I'],
]);

/** A short form of a meaning of record, for a gloss under a word: the first sense, without remarks in brackets. */
export function shortGloss(meaning: string | null): string {
  if (meaning === null) return '?';
  let g = (meaning.split(' | ')[0] ?? meaning)
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*[“"][^”"]*[”"]/g, '')
    .trim();
  g = (g.split(/[;,]| - /)[0] ?? g).trim();
  if (g.length > 16 && g.includes('/')) g = (g.split('/')[0] ?? g).trim();
  g = g.toLowerCase();
  return PROPER.get(g) ?? (g || '?');
}

/** The first sense of a meaning of record, without remarks in brackets: for choices, where a little more helps. */
export function firstSense(meaning: string | null): string {
  if (meaning === null) return '?';
  const s = (meaning.split(' | ')[0] ?? meaning).replace(/\s*\([^)]*\)/g, '').trim();
  return s || meaning;
}

/** How an ending reads inside a gloss. */
const ENDING_GLOSS: Record<string, string> = {
  plural: 's',
  'poss-my': 'my',
  'poss-your': 'your',
  'poss-his': 'his/her/its',
  'poss-our': 'our',
  aan: 'ed',
  'to-a': 'to',
  'prefix-vo': 'un',
  'linker-se': 'of',
};

/** The word-by-word gloss of an analysed word: "dragon-born", "father-his/her/its", "(a name)". */
export function glossOf(a: Analysis): string {
  if (a.kind === 'unknown') return '(not yet explained)';
  if (a.kind === 'name') return '(a name)';
  if (a.entry && (a.kind === 'word' || a.kind === 'variant')) {
    return a.entry.kind === 'name' ? '(a name)' : shortGloss(a.entry.meaning);
  }
  const parts = a.parts.map((p) => {
    if (p.ending) return ENDING_GLOSS[p.ending.id] ?? shortGloss(p.ending.meaning);
    if (p.entry) return p.entry.kind === 'name' ? '(name)' : shortGloss(p.entry.meaning);
    return p.meaning ? shortGloss(p.meaning) : '?';
  });
  if (!parts.length && a.entry) return shortGloss(a.entry.meaning);
  return parts.join('-');
}

/** May this entry be practised as a word? It needs a meaning, and a name is not practised. */
function teachable(dict: Dictionary, key: WordKey): boolean {
  const e = dict.byKey.get(key);
  return !!e && e.meaning !== null && e.kind !== 'name' && e.kind !== 'reserved' && e.kind !== 'affix';
}

/** The dictionary words an analysed word is practised as. */
export function keysOf(a: Analysis, dict: Dictionary): WordKey[] {
  const out: WordKey[] = [];
  for (const p of a.parts) if (p.role === 'word' && p.entry && teachable(dict, p.entry.key) && !out.includes(p.entry.key)) out.push(p.entry.key);
  if (!out.length && a.entry && teachable(dict, a.entry.key)) out.push(a.entry.key);
  return out;
}

/* ---------- lines ---------- */

/** A run of letters and apostrophes is a word; anything else separates words (as in analyse.ts). */
const WORD_OR_GAP = /[A-Za-z']+|[^A-Za-z']+/g;

function word(written: string, runes: RuneToken[], analysis: Analysis, dict: Dictionary): CourseWord {
  return { t: 'word', written, latin: written.toLowerCase(), runes, analysis, gloss: glossOf(analysis), keys: keysOf(analysis, dict) };
}

/** One line given in Latin letters (a dialogue line or a shout), as written. */
export function latinLine(id: string, text: string, translation: string, dict: Dictionary): CourseLine {
  const pieces = text.match(WORD_OR_GAP) ?? [];
  const segments: CourseSegment[] = [];
  for (let i = 0; i < pieces.length; i += 1) {
    let written = pieces[i] ?? '';
    if (!/[A-Za-z]/.test(written)) {
      segments.push({ t: 'sep', text: written });
      continue;
    }
    // Strip apostrophes that are quotation marks, not breaks.
    written = written.replace(/^'+|'+$/g, '');
    const next = pieces[i + 2];
    if (pieces[i + 1] === '-' && next !== undefined && dict.byKey.has(wordKey(`${written}-${next}`))) {
      written = `${written}-${next}`;
      i += 2;
    }
    segments.push(word(written, latinToRunes(written), analyseToken(written.toLowerCase(), dict), dict));
  }
  return { id, segments, translation };
}

/** The words of a line. */
export function wordsOf(line: CourseLine): CourseWord[] {
  return line.segments.filter((s): s is CourseWord => s.t === 'word');
}

/** The words a line is practised as, in order of first appearance. */
function lineKeys(line: CourseLine): WordKey[] {
  const out: WordKey[] = [];
  for (const w of wordsOf(line)) for (const k of w.keys) if (!out.includes(k)) out.push(k);
  return out;
}

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Every text of the course, from the game-texts pack and its translations in the wiki pack. */
export function courseTexts(packs: LoadedPacks, dict: Dictionary): CourseText[] {
  const g = packs.gameTexts;
  if (!g) return [];
  const out: CourseText[] = [];
  const wikiCredit = 'English: the Unofficial Elder Scrolls Pages\' editors (CC BY-SA 2.5); words in brackets are added for English.';

  for (const s of g.shouts ?? []) {
    const line = latinLine(`${s.id}:0`, s.words.join(' '), '', dict);
    const words = wordsOf(line);
    // Only shouts whose every word has a recorded meaning.
    if (words.some((w) => w.analysis.kind === 'unknown' || w.gloss.includes('?'))) continue;
    line.translation = capitalise(words.map((w) => w.gloss).join(', '));
    const name = s.name ?? `${s.words.join(' ')} (a shout used by dragons)`;
    out.push({ id: s.id, kind: 'shout', title: `Shout: ${name}`, note: s.game, lines: [line], credit: 'The meanings are the dictionary\'s, word by word.' });
  }

  const wikiSay = new Map((packs.wiki.sayings ?? []).map((x) => [x.id, x]));
  for (const s of g.sayings ?? []) {
    const tr = wikiSay.get(s.id);
    if (!tr) continue;
    // A line where the source writes two readings with a slash ("Rek/Rok") is left out: the game says one or the other.
    if (s.lines.some((l) => l.includes('/'))) continue;
    const lines = s.lines.map((l, i) => latinLine(`${s.id}:${i}`, l, tr.translation[i] ?? '', dict));
    if (lines.some((l) => !l.translation || wordsOf(l).some((w) => w.analysis.kind === 'unknown' || w.gloss.includes('?')))) continue;
    const speaker = s.speaker.replace(/\s*\(.*\)\s*$/, '') || 'A dragon';
    out.push({ id: s.id, kind: 'saying', title: speaker, note: s.speaker !== speaker ? s.speaker : s.game, lines, credit: wikiCredit });
  }

  const wikiText = new Map(packs.wiki.texts.map((x) => [x.id, x]));
  for (const t of g.texts) {
    const tr = wikiText.get(t.id);
    if (!tr) continue;
    const analysed = analyseText(t, dict);
    const lines: CourseLine[] = analysed.lines.map((segs, i) => ({
      id: `${t.id}:${i}`,
      translation: tr.translation[i] ?? '',
      segments: segs.map((s): CourseSegment => (s.t === 'sep' ? { t: 'sep', text: s.text } : word(s.written, s.runes, s.analysis, dict))),
    }));
    const credit = tr.givenByGame
      ? 'English: as given in the game itself (in the book).'
      : wikiCredit;
    out.push({ id: t.id, kind: 'wall', title: `Word wall: ${t.shout ?? 'a wall in a book'}`, note: t.location, lines, credit });
  }
  return out;
}

/* ---------- the course ---------- */

function card(dict: Dictionary, packs: LoadedPacks, key: WordKey, frequency: number): CourseWordCard {
  const e = dict.byKey.get(key);
  if (!e) throw new Error(`no entry ${key}`);
  const said = e.thuum?.pronunciation?.taught ?? null;
  void packs;
  return {
    key,
    display: e.display,
    runes: latinToRunes(e.display),
    gloss: shortGloss(e.meaning),
    meaning: firstSense(e.meaning),
    label: e.label,
    wordClass: e.wordClass,
    said,
    frequency,
  };
}

function runesOfKey(dict: Dictionary, key: WordKey): RuneId[] {
  const e = dict.byKey.get(key);
  if (!e) return [];
  return latinToRunes(e.display).flatMap((t) => (t.t === 'rune' ? [t.rune] : []));
}

/** A piece the builder can teach: a whole shout or saying, or one line of a wall. */
interface Piece {
  text: CourseText;
  lines: number[];
  keys: WordKey[];
}

/** The grammar rulings a word brings in: those of its endings, and those whose forms list it. */
export function grammarOf(w: CourseWord, packs: LoadedPacks): string[] {
  const out: string[] = [];
  for (const p of w.analysis.parts) if (p.ending?.ruling && !out.includes(p.ending.ruling)) out.push(p.ending.ruling);
  const key = w.analysis.entry?.key ?? wordKey(w.latin);
  for (const r of packs.project.grammar) if (r.forms.some((f) => wordKey(f.form) === key) && !out.includes(r.id)) out.push(r.id);
  return out;
}

export function buildCourse(packs: LoadedPacks, dict: Dictionary): Course {
  const hasTexts = packs.gameTexts !== null && dict.entries.some((e) => e.content === 'game');
  const texts = hasTexts ? courseTexts(packs, dict) : [];
  const byId = new Map<TextId, CourseText>(texts.map((t) => [t.id, t]));

  // How often each word occurs across the course's texts.
  const freq = new Map<WordKey, number>();
  for (const t of texts) for (const l of t.lines) for (const w of wordsOf(l)) for (const k of w.keys) freq.set(k, (freq.get(k) ?? 0) + 1);

  const lessons: CourseLesson[] = [];
  const known = new Set<WordKey>();
  const seenGrammar = new Set<string>();

  // Unit 1: the runes, with words that can be read with the runes met so far.
  const runesKnown = new Set<RuneId>();
  for (let g = 0; g * RUNE_GROUP < RUNE_ORDER.length; g += 1) {
    const group = RUNE_ORDER.slice(g * RUNE_GROUP, (g + 1) * RUNE_GROUP);
    group.forEach((r) => runesKnown.add(r));
    const words = [...freq.keys()]
      .filter((k) => !known.has(k))
      .filter((k) => {
        const rs = runesOfKey(dict, k);
        return rs.length > 0 && rs.length <= 5 && rs.every((r) => runesKnown.has(r)) && rs.some((r) => group.includes(r));
      })
      .sort((a, b) => (freq.get(b) ?? 0) - (freq.get(a) ?? 0) || runesOfKey(dict, a).length - runesOfKey(dict, b).length || (a < b ? -1 : 1))
      .slice(0, WORDS_PER_RUNE_LESSON);
    words.forEach((k) => known.add(k));
    lessons.push({
      id: String(lessons.length + 1),
      number: lessons.length + 1,
      unit: 1,
      kind: 'runes',
      title: `Runes: ${group.map((r) => r.toLowerCase()).join(' ')}`,
      newRunes: group,
      newWords: words,
      readings: [],
      grammar: [],
    });
  }

  // Later units: real lines, in the order that brings the fewest and most useful new words.
  const cost = (keys: WordKey[]) => keys.reduce((s, k) => s + 1 / (freq.get(k) ?? 1), 0);
  const nextLine = new Map<TextId, number>();
  const available = (): Piece[] => {
    const out: Piece[] = [];
    for (const t of texts) {
      const at = nextLine.get(t.id) ?? 0;
      if (at >= t.lines.length) continue;
      if (t.kind === 'wall') {
        const line = t.lines[at];
        if (line) out.push({ text: t, lines: [at], keys: lineKeys(line) });
      } else {
        const keys: WordKey[] = [];
        for (const l of t.lines) for (const k of lineKeys(l)) if (!keys.includes(k)) keys.push(k);
        out.push({ text: t, lines: t.lines.map((_, i) => i), keys });
      }
    }
    return out;
  };
  const fresh = (p: Piece) => p.keys.filter((k) => !known.has(k));
  // A word wall once begun is read on to its end before another text is begun, so its lines stay together.
  const begun = (p: Piece) => (p.text.kind === 'wall' && (p.lines[0] ?? 0) > 0 ? 0 : 1);
  const order = (a: Piece, b: Piece) => {
    const fa = fresh(a);
    const fb = fresh(b);
    return begun(a) - begun(b) || cost(fa) - cost(fb) || fa.length - fb.length || b.lines.length - a.lines.length || (a.text.id < b.text.id ? -1 : a.text.id > b.text.id ? 1 : a.lines[0]! - b.lines[0]!);
  };
  const take = (p: Piece, into: LessonReading[], newWords: WordKey[], review: boolean) => {
    for (const k of fresh(p)) {
      known.add(k);
      newWords.push(k);
    }
    const last = into[into.length - 1];
    if (last && last.text === p.text.id && !review && !last.review) last.lines.push(...p.lines);
    else into.push({ text: p.text.id, lines: [...p.lines], review });
    nextLine.set(p.text.id, (p.lines[p.lines.length - 1] ?? 0) + 1);
  };

  let opening = true;
  for (;;) {
    if (!available().length) break;
    const readings: LessonReading[] = [];
    const newWords: WordKey[] = [];
    let lines = 0;
    // First, part of a word wall: the one begun, or the one whose next line costs least; at most WALL_LINES lines,
    // leaving room for spoken lines unless one wall line alone fills the lesson.
    let wallLines = 0;
    // The first text lesson opens with the line most learners already know: Fus Ro Dah.
    if (opening) {
      opening = false;
      const first = available().find((p) => p.text.id === OPENING_TEXT);
      if (first) {
        take(first, readings, newWords, false);
        lines += first.lines.length;
      }
    }
    for (;;) {
      const walls = available().filter((p) => p.text.kind === 'wall').sort(order);
      const p = walls[0];
      if (!p || wallLines >= WALL_LINES) break;
      const isBegun = begun(p) === 0 || wallLines > 0;
      if (!isBegun && fresh(p).length === 0) break;
      const room = MAX_NEW - SPOKEN_ROOM - newWords.length;
      if (readings.length > 0 && fresh(p).length > room) break;
      if (readings.length === 0 && fresh(p).length > HARD_NEW && !isBegun) break;
      take(p, readings, newWords, false);
      lines += 1;
      wallLines += 1;
    }
    // Then spoken lines and shouts, cheapest first, up to MAX_NEW new words and MAX_LINES lines.
    for (;;) {
      const pool = available().filter((p) => p.text.kind !== 'wall' && fresh(p).length > 0).sort(order);
      const room = MAX_NEW - newWords.length;
      const fit = pool.find((p) => fresh(p).length <= room && lines + p.lines.length <= MAX_LINES)
        ?? (readings.length === 0 ? pool.find((p) => fresh(p).length <= HARD_NEW) ?? pool[0] : undefined);
      if (!fit) break;
      take(fit, readings, newWords, false);
      lines += fit.lines.length;
      if (newWords.length >= MAX_NEW || lines >= MAX_LINES) break;
    }
    // Nothing else left with new words: the next wall line, whatever it brings.
    if (!readings.length) {
      const p = available().filter((x) => fresh(x).length > 0).sort(order)[0];
      if (p) {
        take(p, readings, newWords, false);
        lines += p.lines.length;
      }
    }
    // Then a little reading with no new words, the longest first.
    let reviews = 0;
    for (;;) {
      if (reviews >= MAX_REVIEW_READINGS) break;
      const free = available()
        .filter((p) => fresh(p).length === 0)
        .sort((a, b) => b.lines.length - a.lines.length || (a.text.id < b.text.id ? -1 : 1));
      const p = free[0];
      if (!p || (newWords.length > 0 && lines + p.lines.length > MAX_LINES + 2)) break;
      take(p, readings, newWords, true);
      lines += p.lines.length;
      reviews += 1;
    }
    if (!readings.length) break;

    const grammar: string[] = [];
    for (const r of readings) {
      const t = byId.get(r.text);
      for (const i of r.lines) for (const w of wordsOf(t!.lines[i]!)) for (const g of grammarOf(w, packs)) {
        if (!seenGrammar.has(g)) {
          seenGrammar.add(g);
          grammar.push(g);
        }
      }
    }
    const titles = [...new Set(readings.map((r) => byId.get(r.text)!.title))];
    lessons.push({
      id: String(lessons.length + 1),
      number: lessons.length + 1,
      unit: 0,
      kind: 'text',
      title: titles.length > 2 ? `${titles.slice(0, 2).join(' · ')} and more` : titles.join(' · '),
      newRunes: [],
      newWords,
      readings,
      grammar,
    });
  }

  // When every word of each text has been taught.
  const taughtIn = new Map<WordKey, number>();
  for (const l of lessons) for (const k of l.newWords) taughtIn.set(k, l.number);
  const readableAfter = new Map<TextId, number>();
  for (const t of texts) {
    let at = 0;
    for (const l of t.lines) for (const k of lineKeys(l)) at = Math.max(at, taughtIn.get(k) ?? Number.POSITIVE_INFINITY);
    const shown = lessons.filter((l) => l.readings.some((r) => r.text === t.id)).map((l) => l.number);
    at = Math.max(at, ...shown);
    if (Number.isFinite(at)) readableAfter.set(t.id, at);
  }

  // Units: the runes, then groups of LESSONS_PER_UNIT.
  const runeCount = lessons.filter((l) => l.kind === 'runes').length;
  const units: CourseUnit[] = [{ number: 1, title: 'The runes', first: 1, last: runeCount, wallsReadable: 0 }];
  for (let first = runeCount + 1; first <= lessons.length; first += LESSONS_PER_UNIT) {
    const last = Math.min(first + LESSONS_PER_UNIT - 1, lessons.length);
    const n = units.length + 1;
    units.push({ number: n, title: `Unit ${n}`, first, last, wallsReadable: 0 });
  }
  for (const u of units) {
    for (let i = u.first; i <= u.last; i += 1) lessons[i - 1]!.unit = u.number;
    u.wallsReadable = texts.filter((t) => t.kind === 'wall' && (readableAfter.get(t.id) ?? Infinity) <= u.last).length;
  }

  const words = new Map<WordKey, CourseWordCard>();
  for (const l of lessons) for (const k of l.newWords) words.set(k, card(dict, packs, k, freq.get(k) ?? 0));

  return {
    units,
    lessons,
    words,
    texts: byId,
    readableAfter,
    totals: {
      walls: texts.filter((t) => t.kind === 'wall').length,
      sayings: texts.filter((t) => t.kind === 'saying').length,
      shouts: texts.filter((t) => t.kind === 'shout').length,
      words: words.size,
    },
    hasTexts: texts.length > 0,
  };
}

/** The line with this id ("<text id>:<index>"), and its text. */
export function findLine(course: Course, id: string): { text: CourseText; line: CourseLine } | null {
  const cut = id.lastIndexOf(':');
  const text = course.texts.get(id.slice(0, cut));
  const line = text?.lines[Number(id.slice(cut + 1))];
  return text && line ? { text, line } : null;
}

export const RUNE_ITEM = (r: RuneId): string => `rune:${r}`;
export const WORD_ITEM = (k: WordKey): string => `word:${k}`;
