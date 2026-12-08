// SPDX-License-Identifier: GPL-3.0-or-later
// The questions of lessons and reviews (ARCHITECTURE.md section 12). Pure: the same seed gives the same questions.
//
// - Every question asks for recall; the answer is shown after a miss (Pashler and others 2005).
// - A word is asked both ways: from runes to meaning, and from meaning to the word, which is also built rune by rune
//   (productive practice gives productive knowledge: Webb 2009).
// - The wrong choices for a rune are the runes drawn most like it. Telling similar shapes apart is where mixing them
//   helps most (Brunmair and Richter 2019, a meta-analysis of interleaved learning).
import { marksOf } from '../glyphs/data';
import type { Mark } from '../glyphs/shapes';
import type { Course, CourseLesson, Exercise, ItemId, RuneId, RuneToken, WordKey } from '../types';
import { RUNE_IDS } from '../types';
import { findLine, RUNE_ITEM, WORD_ITEM, wordsOf } from './course';
import { runesToLatin } from './runes';

/* ---------- randomness that can be repeated ---------- */

export type Rng = () => number;

/** A small seeded generator (mulberry32). */
export function seeded(seed: string): Rng {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i += 1) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(xs: readonly T[], rnd: Rng): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

/* ---------- which runes look alike ---------- */

function centre(m: Mark): [number, number] {
  if (m.k === 'dot') return m.c;
  if (m.k === 'slash' || m.k === 'fall') return [(m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2];
  return [(m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2];
}

/** How alike two runes are drawn: the share of their marks that match in kind and place (0 to 1). */
export function likeness(a: RuneId, b: RuneId): number {
  const ma = marksOf(a) ?? [];
  const mb = marksOf(b) ?? [];
  if (!ma.length || !mb.length) return 0;
  const used = new Set<number>();
  let same = 0;
  for (const x of ma) {
    const [cx, cy] = centre(x);
    const i = mb.findIndex((y, j) => !used.has(j) && y.k === x.k && Math.hypot(centre(y)[0] - cx, centre(y)[1] - cy) < 20);
    if (i >= 0) {
      used.add(i);
      same += 1;
    }
  }
  return same / Math.max(ma.length, mb.length);
}

const LIKE = new Map<RuneId, RuneId[]>();
/** The other runes, most alike first. */
export function lookalikes(r: RuneId): RuneId[] {
  let out = LIKE.get(r);
  if (!out) {
    out = RUNE_IDS.filter((x) => x !== r).sort((x, y) => likeness(r, y) - likeness(r, x) || (x < y ? -1 : 1));
    LIKE.set(r, out);
  }
  return out;
}

/** Three wrong runes for a question about r: two of the most alike, one from the runes the learner is working on. */
function runeChoices(r: RuneId, pool: readonly RuneId[], rnd: Rng): RuneId[] {
  const like = lookalikes(r).slice(0, 4);
  const picks = new Set<RuneId>(shuffle(like, rnd).slice(0, 2));
  for (const x of shuffle(pool.filter((x) => x !== r), rnd)) {
    if (picks.size >= 3) break;
    picks.add(x);
  }
  for (const x of lookalikes(r)) {
    if (picks.size >= 3) break;
    picks.add(x);
  }
  return shuffle([r, ...picks], rnd);
}

/* ---------- words ---------- */

const runeIds = (tokens: readonly RuneToken[]): RuneId[] => tokens.flatMap((t) => (t.t === 'rune' ? [t.rune] : []));

/** Wrong spellings for decoding: the word with one rune swapped for one drawn like it, and other words of the course. */
function spellingChoices(course: Course, key: WordKey, rnd: Rng): { choices: string[]; answer: string } {
  const card = course.words.get(key)!;
  const answer = runesToLatin(card.runes);
  const out = new Set<string>([answer]);
  const ids = card.runes.map((t, i) => [t, i] as const).filter(([t]) => t.t === 'rune');
  for (const [t, i] of shuffle(ids, rnd)) {
    if (out.size >= 3 || t.t !== 'rune') break;
    const swap = lookalikes(t.rune)[Math.floor(rnd() * 2)]!;
    const tokens = card.runes.map((x, j) => (j === i ? ({ t: 'rune', rune: swap } as RuneToken) : x));
    out.add(runesToLatin(tokens));
  }
  const others = shuffle([...course.words.values()].filter((c) => c.key !== key && Math.abs(c.runes.length - card.runes.length) <= 1), rnd);
  for (const c of others) {
    if (out.size >= 4) break;
    out.add(runesToLatin(c.runes));
  }
  return { choices: shuffle([...out], rnd), answer };
}

/** Other words to choose between: preferably met already, of the same word type. */
function otherWords(course: Course, key: WordKey, met: readonly WordKey[], rnd: Rng, n: number): WordKey[] {
  const card = course.words.get(key)!;
  const gloss = new Set([card.gloss]);
  const display = new Set([card.display.toLowerCase()]);
  const out: WordKey[] = [];
  const consider = (keys: WordKey[]) => {
    for (const k of keys) {
      if (out.length >= n) return;
      const c = course.words.get(k);
      if (!c || k === key || gloss.has(c.gloss) || display.has(c.display.toLowerCase())) continue;
      gloss.add(c.gloss);
      display.add(c.display.toLowerCase());
      out.push(k);
    }
  };
  const all = [...course.words.keys()];
  const sameType = (k: WordKey) => course.words.get(k)?.wordClass === card.wordClass;
  consider(shuffle(met.filter(sameType), rnd));
  consider(shuffle(met, rnd));
  consider(shuffle(all.filter(sameType), rnd));
  consider(shuffle(all, rnd));
  return out;
}

export function meaningQuestion(course: Course, key: WordKey, met: readonly WordKey[], rnd: Rng): Exercise {
  const card = course.words.get(key)!;
  const others = otherWords(course, key, met, rnd, 3).map((k) => course.words.get(k)!.gloss);
  return { kind: 'meaning', item: WORD_ITEM(key), key, choices: shuffle([card.gloss, ...others], rnd), answer: card.gloss };
}

export function formQuestion(course: Course, key: WordKey, met: readonly WordKey[], rnd: Rng): Exercise {
  return { kind: 'form', item: WORD_ITEM(key), key, choices: shuffle([key, ...otherWords(course, key, met, rnd, 3)], rnd) };
}

export function decodeQuestion(course: Course, key: WordKey, rnd: Rng): Exercise {
  return { kind: 'decode', item: WORD_ITEM(key), key, ...spellingChoices(course, key, rnd) };
}

/** Build the word from tiles: its own runes and up to three that look like them. */
export function spellQuestion(course: Course, key: WordKey, rnd: Rng): Exercise {
  const card = course.words.get(key)!;
  const own = runeIds(card.runes);
  const extra = new Set<RuneId>();
  for (const r of shuffle(own, rnd)) {
    for (const x of lookalikes(r).slice(0, 3)) {
      if (extra.size >= 3) break;
      if (!own.includes(x)) {
        extra.add(x);
        break;
      }
    }
  }
  const tiles: RuneToken[] = [...card.runes.filter((t) => t.t === 'rune' || t.t === 'break'), ...[...extra].map((rune) => ({ t: 'rune', rune }) as RuneToken)];
  return { kind: 'spell', item: WORD_ITEM(key), key, tiles: shuffle(tiles, rnd), answer: card.runes.filter((t) => t.t === 'rune' || t.t === 'break') };
}

export function runeQuestion(rune: RuneId, pool: readonly RuneId[], rnd: Rng, pick: boolean): Exercise {
  return { kind: pick ? 'rune-pick' : 'rune-name', item: RUNE_ITEM(rune), rune, choices: runeChoices(rune, pool, rnd) };
}

/** Put the line's words in order. Only for lines of three to eight words, not already in order once shuffled. */
export function orderQuestion(course: Course, lineId: string, rnd: Rng): Exercise | null {
  const found = findLine(course, lineId);
  if (!found) return null;
  const n = wordsOf(found.line).length;
  if (n < 3 || n > 8) return null;
  const idx = [...Array(n).keys()];
  let order = shuffle(idx, rnd);
  for (let i = 0; i < 5 && order.every((x, j) => x === j); i += 1) order = shuffle(idx, rnd);
  if (order.every((x, j) => x === j)) order = [...idx].reverse();
  return { kind: 'order', line: lineId, order };
}

/** Read the line, choose its English from four. */
export function translateQuestion(course: Course, lineId: string, near: readonly string[], rnd: Rng): Exercise | null {
  const found = findLine(course, lineId);
  if (!found || !found.line.translation) return null;
  const answer = found.line.translation;
  const out = new Set<string>([answer]);
  const fromLines = (ids: readonly string[]) => {
    for (const id of shuffle(ids, rnd)) {
      if (out.size >= 4) return;
      const t = findLine(course, id)?.line.translation;
      if (t) out.add(t);
    }
  };
  fromLines(near.filter((x) => x !== lineId));
  if (out.size < 4) {
    const all: string[] = [];
    for (const t of course.texts.values()) for (const l of t.lines) if (t.kind === found.text.kind) all.push(l.id);
    fromLines(all);
  }
  if (out.size < 2) return null;
  return { kind: 'translate', line: lineId, choices: shuffle([...out], rnd), answer };
}

/** The ids of the lines a lesson reads, in order. */
export function lessonLines(lesson: CourseLesson): string[] {
  return lesson.readings.flatMap((r) => r.lines.map((i) => `${r.text}:${i}`));
}

/** The words met by the end of a lesson. */
export function wordsMetBy(course: Course, lessonNumber: number): WordKey[] {
  return course.lessons.slice(0, lessonNumber).flatMap((l) => l.newWords);
}

/** The runes met by the end of a lesson. */
export function runesMetBy(course: Course, lessonNumber: number): RuneId[] {
  return course.lessons.slice(0, lessonNumber).flatMap((l) => l.newRunes);
}

/**
 * The practice round of a lesson, mixed: each new rune both ways; each new word from runes to meaning and back
 * (built from tiles when it is short); its spelling decoded where it uses a rune of this lesson; then the lines read.
 */
export function lessonPractice(course: Course, lesson: CourseLesson, seed: string): Exercise[] {
  const rnd = seeded(`${seed}:${lesson.id}`);
  const met = wordsMetBy(course, lesson.number);
  const pool = runesMetBy(course, lesson.number);
  const items: Exercise[] = [];
  for (const r of lesson.newRunes) {
    items.push(runeQuestion(r, pool.length ? pool : lesson.newRunes, rnd, false));
    items.push(runeQuestion(r, pool.length ? pool : lesson.newRunes, rnd, true));
  }
  for (const k of lesson.newWords) {
    const card = course.words.get(k);
    if (!card) continue;
    const rs = runeIds(card.runes);
    if (lesson.kind === 'runes' || rs.some((r) => lesson.newRunes.includes(r))) items.push(decodeQuestion(course, k, rnd));
    items.push(meaningQuestion(course, k, met, rnd));
    items.push(rs.length <= 7 ? spellQuestion(course, k, rnd) : formQuestion(course, k, met, rnd));
  }
  const mixed = shuffle(items, rnd);
  const lines = lessonLines(lesson);
  const reading: Exercise[] = [];
  for (const id of lines) {
    const o = orderQuestion(course, id, rnd);
    if (o) reading.push(o);
  }
  for (const id of lines) {
    const t = translateQuestion(course, id, lines, rnd);
    if (t) reading.push(t);
  }
  return [...mixed, ...reading];
}

/**
 * A review: the items given, each asked one way, the way chosen by how often it has been asked, then up to two lines
 * from lessons finished, read and translated (reading fluently, one of Nation's four strands).
 */
export function reviewRound(
  course: Course,
  items: readonly ItemId[],
  reps: (item: ItemId) => number,
  linesDone: readonly string[],
  seed: string,
): Exercise[] {
  const rnd = seeded(seed);
  const met = [...course.words.keys()];
  const allRunes = [...RUNE_IDS];
  const out: Exercise[] = [];
  for (const item of items) {
    const n = reps(item);
    if (item.startsWith('rune:')) {
      const r = item.slice(5) as RuneId;
      if ((RUNE_IDS as readonly string[]).includes(r)) out.push(runeQuestion(r, allRunes, rnd, n % 2 === 1));
      continue;
    }
    const key = item.slice(5);
    const card = course.words.get(key);
    if (!card) continue;
    const way = n % 3;
    if (way === 0) out.push(meaningQuestion(course, key, met, rnd));
    else if (way === 1) out.push(runeIds(card.runes).length <= 7 ? spellQuestion(course, key, rnd) : formQuestion(course, key, met, rnd));
    else out.push(formQuestion(course, key, met, rnd));
  }
  const mixed = shuffle(out, rnd);
  for (const id of shuffle(linesDone, rnd).slice(0, 2)) {
    const t = translateQuestion(course, id, linesDone, rnd);
    if (t) mixed.push(t);
  }
  return mixed;
}
