// SPDX-License-Identifier: GPL-3.0-or-later
// The course: its order, its questions, the schedule of reviews, and how progress is kept.
// Reads public/packs/ as last built: run "npm run packs" first.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildDictionary } from '../src/engine';
import { buildCourse, findLine, HARD_NEW, OPENING_TEXT, RUNE_GROUP, wordsOf } from '../src/engine/course';
import { lessonLines, lessonPractice, reviewRound, runesMetBy, wordsMetBy } from '../src/engine/exercises';
import { addDays, answer, dayOf, GAPS, isDue, isKnown, isRecalled, meet } from '../src/engine/schedule';
import { defaultSettings, emptyCourse, emptyProgress, finishLesson, makeBackup, meetItems, normaliseCourse, parseBackup, recordCourseAnswer } from '../src/store';
import type { Course, Exercise, GameTextsPack, LoadedPacks, PackManifest, ProjectPack, RuneToken, ThuumPack, WikiPack } from '../src/types';
import { PACK_FILES, RUNE_IDS } from '../src/types';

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
const course: Course = buildCourse(packs, dict);
const runeIds = (ts: readonly RuneToken[]) => ts.flatMap((t) => (t.t === 'rune' ? [t.rune] : []));

describe('the order of the course', () => {
  it('numbers its lessons 1, 2, 3 and so on, and its units cover them all in turn', () => {
    course.lessons.forEach((l, i) => {
      expect(l.number).toBe(i + 1);
      expect(l.id).toBe(String(i + 1));
    });
    let next = 1;
    for (const u of course.units) {
      expect(u.first).toBe(next);
      expect(u.last).toBeGreaterThanOrEqual(u.first);
      next = u.last + 1;
    }
    expect(next).toBe(course.lessons.length + 1);
  });

  it('teaches all 34 runes once, a few at a time, before any text', () => {
    const runeLessons = course.lessons.filter((l) => l.kind === 'runes');
    expect(course.lessons.slice(0, runeLessons.length).every((l) => l.kind === 'runes')).toBe(true);
    const taught = runeLessons.flatMap((l) => l.newRunes);
    expect([...taught].sort()).toEqual([...RUNE_IDS].sort());
    for (const l of runeLessons) expect(l.newRunes.length).toBeLessThanOrEqual(RUNE_GROUP);
  });

  it('gives each rune lesson only words made of runes already met', () => {
    for (const l of course.lessons.filter((x) => x.kind === 'runes')) {
      const met = new Set(runesMetBy(course, l.number));
      for (const k of l.newWords) {
        const card = course.words.get(k)!;
        for (const r of runeIds(card.runes)) expect(met.has(r), `${k} in lesson ${l.number} uses ${r}`).toBe(true);
      }
    }
  });

  it('introduces every word of a line in or before the lesson that reads it', () => {
    for (const l of course.lessons) {
      const met = new Set(wordsMetBy(course, l.number));
      for (const id of lessonLines(l)) {
        const found = findLine(course, id);
        expect(found, id).not.toBeNull();
        for (const w of wordsOf(found!.line)) for (const k of w.keys) expect(met.has(k), `${k} in ${id}, lesson ${l.number}`).toBe(true);
      }
    }
  });

  it('keeps new words per lesson within the limit and never introduces a word twice', () => {
    const seen = new Set<string>();
    for (const l of course.lessons) {
      expect(l.newWords.length, `lesson ${l.number}`).toBeLessThanOrEqual(HARD_NEW);
      for (const k of l.newWords) {
        expect(seen.has(k), `${k} again in lesson ${l.number}`).toBe(false);
        seen.add(k);
        expect(course.words.has(k)).toBe(true);
      }
    }
  });

  it('reads every line of every text somewhere in the course', () => {
    const read = new Map<string, Set<number>>();
    for (const l of course.lessons)
      for (const r of l.readings) {
        const s = read.get(r.text) ?? new Set<number>();
        for (const i of r.lines) s.add(i);
        read.set(r.text, s);
      }
    for (const [id, t] of course.texts) expect(read.get(id)?.size ?? 0, id).toBe(t.lines.length);
  });

  it('gives every word taught a plain gloss', () => {
    for (const c of course.words.values()) {
      expect(c.gloss.length, c.key).toBeGreaterThan(0);
      expect(c.gloss, c.key).not.toMatch(/\?/);
    }
  });

  it.runIf(hasGameTexts)('opens the texts with Fus Ro Dah and reaches every word wall', () => {
    const first = course.lessons.find((l) => l.kind === 'text')!;
    expect(first.readings[0]?.text).toBe(OPENING_TEXT);
    expect(course.hasTexts).toBe(true);
    const walls = course.units.map((u) => u.wallsReadable);
    for (let i = 1; i < walls.length; i += 1) expect(walls[i]).toBeGreaterThanOrEqual(walls[i - 1]!);
    expect(walls[walls.length - 1]).toBe(course.totals.walls);
  });

  it('is the rune lessons only when the game texts are not there', () => {
    const bare = { ...packs, gameTexts: null };
    const c = buildCourse(bare, buildDictionary(bare, { showGame: true, showProject: true }));
    expect(c.hasTexts).toBe(false);
    expect(c.lessons.every((l) => l.kind === 'runes')).toBe(true);
    expect(c.lessons.flatMap((l) => l.newRunes)).toHaveLength(34);
  });
});

describe('questions', () => {
  const checkOne = (ex: Exercise) => {
    switch (ex.kind) {
      case 'rune-name':
      case 'rune-pick':
        expect(ex.choices.filter((c) => c === ex.rune)).toHaveLength(1);
        expect(new Set(ex.choices).size).toBe(ex.choices.length);
        break;
      case 'decode':
      case 'meaning':
      case 'translate':
        expect(ex.choices.filter((c) => c === ex.answer), JSON.stringify(ex)).toHaveLength(1);
        expect(new Set(ex.choices).size).toBe(ex.choices.length);
        expect(ex.choices.length).toBeGreaterThanOrEqual(2);
        break;
      case 'form':
        expect(ex.choices.filter((c) => c === ex.key)).toHaveLength(1);
        expect(new Set(ex.choices).size).toBe(ex.choices.length);
        break;
      case 'spell': {
        const pool = ex.tiles.map((t) => (t.t === 'rune' ? t.rune : "'"));
        for (const t of ex.answer) {
          const i = pool.indexOf(t.t === 'rune' ? t.rune : "'");
          expect(i, ex.key).toBeGreaterThanOrEqual(0);
          pool.splice(i, 1);
        }
        break;
      }
      case 'order': {
        const n = wordsOf(findLine(course, ex.line)!.line).length;
        expect([...ex.order].sort((a, b) => a - b)).toEqual([...Array(n).keys()]);
        expect(ex.order.some((v, i) => v !== i)).toBe(true);
        break;
      }
    }
  };

  it('has its answer among its choices exactly once, in every lesson', () => {
    for (const l of course.lessons) {
      const round = lessonPractice(course, l, 'test');
      expect(round.length, `lesson ${l.number}`).toBeGreaterThan(0);
      round.forEach(checkOne);
    }
  });

  it('asks the same questions for the same seed', () => {
    const l = course.lessons[Math.min(9, course.lessons.length - 1)]!;
    expect(lessonPractice(course, l, 'a')).toEqual(lessonPractice(course, l, 'a'));
  });

  it('builds a review from the items given, with lines from lessons done', () => {
    const items = ['rune:O', 'rune:N', ...[...course.words.keys()].slice(0, 6).map((k) => `word:${k}`)];
    const lines = course.lessons.slice(0, 10).flatMap(lessonLines);
    const round = reviewRound(course, items, () => 1, lines, 'seed');
    round.forEach(checkOne);
    const asked = round.flatMap((e) => ('item' in e ? [e.item] : []));
    expect([...asked].sort()).toEqual([...items].sort());
  });
});

describe('the schedule', () => {
  const at = (day: string) => new Date(`${day}T12:00:00`);

  it('moves a word up a box for each day it is recalled, with longer gaps', () => {
    let s = meet(at('2026-01-10'));
    expect(s).toMatchObject({ box: 0, due: '2026-01-10' });
    s = answer(s, true, at('2026-01-10'));
    expect(s).toMatchObject({ box: 1, due: '2026-01-11', goodDays: ['2026-01-10'] });
    const again = answer(s, true, at('2026-01-10'));
    expect(again).toMatchObject({ box: 1, due: '2026-01-11', reps: 2 });
    s = answer(s, true, at('2026-01-11'));
    expect(s).toMatchObject({ box: 2, due: addDays('2026-01-11', GAPS[2]) });
  });

  it('sends a missed word back to box 1, and relearning it that day does not count as a good day', () => {
    let s = meet(at('2026-01-01'));
    for (const d of ['2026-01-01', '2026-01-02', '2026-01-05']) s = answer(s, true, at(d));
    expect(s.box).toBe(3);
    s = answer(s, false, at('2026-01-12'));
    expect(s).toMatchObject({ box: 1, due: '2026-01-13', lapses: 1, missed: '2026-01-12' });
    const relearned = answer(s, true, at('2026-01-12'));
    expect(relearned).toMatchObject({ box: 1, due: '2026-01-13' });
    expect(relearned.goodDays).toEqual(s.goodDays);
  });

  it('counts a word known after three good days, the last a week after the one before', () => {
    const base = { ...meet(at('2026-01-01')), box: 3 };
    expect(isKnown({ ...base, goodDays: ['2026-01-01', '2026-01-02', '2026-01-09'] })).toBe(true);
    expect(isKnown({ ...base, goodDays: ['2026-01-01', '2026-01-02', '2026-01-08'] })).toBe(false);
    expect(isKnown({ ...base, goodDays: ['2026-01-01', '2026-01-20'] })).toBe(false);
    expect(isRecalled({ ...base, goodDays: ['2026-01-01', '2026-01-20'] })).toBe(true);
  });

  it('makes a word left unlearned in its lesson due the next day', () => {
    const missed = answer(meet(at('2026-03-01')), false, at('2026-03-01'));
    expect(missed.box).toBe(0);
    expect(isDue(missed, at('2026-03-01'))).toBe(false);
    expect(isDue(missed, at('2026-03-02'))).toBe(true);
    expect(dayOf(at('2026-03-02'))).toBe('2026-03-02');
  });
});

describe('course progress', () => {
  const now = new Date('2026-12-08T12:00:00');

  it('meets items once and records answers and the lesson done', () => {
    let p = meetItems(emptyCourse(), ['rune:O', 'word:ok'], now);
    expect(meetItems(p, ['rune:O'], now)).toBe(p);
    p = recordCourseAnswer(p, 'word:ok', true, now);
    p = finishLesson(p, '1', now);
    expect(p.items['word:ok']?.box).toBe(1);
    expect(p.done['1']).toBe(now.toISOString());
    expect(p.days[dayOf(now)]).toBe(1);
  });

  it('repairs damaged progress instead of failing', () => {
    const p = normaliseCourse({
      latin: 'sometimes',
      items: { 'rune:O': { box: 99, due: '2026-12-09', goodDays: ['x', '2026-12-08'], last: 'z' }, 'bad id': { due: '2026-12-09', last: 'z' }, 'word:fus': { due: 'tomorrow' } },
      done: { '1': 'x', lesson: 'y' },
      days: { '2026-12-08': 4, nope: 2 },
    });
    expect(p.latin).toBe('fade');
    expect(Object.keys(p.items)).toEqual(['rune:O']);
    expect(p.items['rune:O']).toMatchObject({ box: 8, goodDays: ['2026-12-08'] });
    expect(p.done).toEqual({ '1': 'x' });
    expect(p.days).toEqual({ '2026-12-08': 4 });
    expect(normaliseCourse(null)).toEqual(emptyCourse());
  });

  it('goes into a backup and comes back out, and an older backup without it still reads', () => {
    const c = finishLesson(recordCourseAnswer(meetItems(emptyCourse(), ['rune:O'], now), 'rune:O', true, now), '1', now);
    const withCourse = makeBackup(defaultSettings(), emptyProgress(), now, c);
    expect(parseBackup(JSON.stringify(withCourse)).course).toEqual(c);
    const old = makeBackup(defaultSettings(), emptyProgress(), now);
    expect('course' in old).toBe(false);
    expect(parseBackup(JSON.stringify(old)).course).toBeUndefined();
  });
});
