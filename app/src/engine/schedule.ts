// SPDX-License-Identifier: GPL-3.0-or-later
// When each word and rune comes back for review (ARCHITECTURE.md section 12).
//
// What the research supports, and so what this does:
// - Recall from memory with the answer shown after a miss beats reading again (Karpicke and Roediger 2008; Pashler and
//   others 2005). Every review is a question.
// - Spacing over days beats massing, and longer gaps hold better at delayed tests; expanding and equal gaps did not differ
//   (Kim and Webb 2022, a meta-analysis of 48 second-language experiments). So the gaps grow, by days.
// - One correct recall in each of several sessions on different days beats many in one session (Rawson, Dunlosky and
//   Sciartelli 2013, "successive relearning"). So a second correct answer on the same day does not move an item up.
// - Mastery, as the design proposal set it (section 5.3): correct recall on three separate days, the last at least a
//   week after the one before.
// No study shows that one scheduling formula teaches more than another, so this one is kept plain and replaceable.
import type { ItemState } from '../types';

/** Days to wait after a correct recall that leaves the item in box n (index n). Box 0 is "met, not yet recalled". */
export const GAPS = [0, 1, 3, 7, 14, 30, 60, 120, 240] as const;
export const TOP_BOX = GAPS.length - 1;

/** The learner's local date of a moment, YYYY-MM-DD. */
export function dayOf(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** A day plus n days. */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const t = new Date(y ?? 1970, (m ?? 1) - 1, (d ?? 1) + n);
  return dayOf(t);
}

/** Whole days from a to b (b later: positive). */
export function daysBetween(a: string, b: string): number {
  const [ya, ma, da] = a.split('-').map(Number);
  const [yb, mb, db] = b.split('-').map(Number);
  const ta = Date.UTC(ya ?? 1970, (ma ?? 1) - 1, da ?? 1);
  const tb = Date.UTC(yb ?? 1970, (mb ?? 1) - 1, db ?? 1);
  return Math.round((tb - ta) / 86400000);
}

/** The state of an item just met in a lesson. */
export function meet(now: Date): ItemState {
  return { box: 0, due: dayOf(now), goodDays: [], reps: 0, lapses: 0, missed: null, last: now.toISOString() };
}

/**
 * The state after one answer. A correct recall on a day the item has not yet been recalled moves it up one box and
 * sets the next review GAPS[box] days later. A miss sends it to box 1, due the next day; within a session the screen
 * asks it again until it is answered, and that answer leaves it in box 1. In a lesson (box 0) the first correct answer,
 * after any misses, puts it in box 1, due the next day.
 */
export function answer(state: ItemState | undefined, correct: boolean, now: Date): ItemState {
  const today = dayOf(now);
  const s: ItemState = state ?? meet(now);
  const base = { ...s, reps: s.reps + 1, last: now.toISOString() };
  if (!correct) {
    return { ...base, box: Math.min(s.box, 1), due: s.box === 0 ? today : addDays(today, 1), lapses: s.lapses + 1, missed: today };
  }
  // Relearning after a miss in a review: it stays in box 1 and comes back tomorrow; the day does not count as a good day.
  if (s.box >= 1 && s.missed === today) return { ...base, box: 1, due: addDays(today, 1) };
  const already = s.goodDays[s.goodDays.length - 1] === today;
  if (already) return base;
  const box = Math.min(s.box + 1, TOP_BOX);
  return { ...base, box, due: addDays(today, GAPS[box] ?? 1), goodDays: [...s.goodDays, today].slice(-3) };
}

/**
 * Is the item due for review on this day? An item in box 0 is learned in its lesson that day; if that day passes without
 * a correct answer (the lesson left unfinished, or every try missed), it is due from the next day on.
 */
export function isDue(state: ItemState, now: Date): boolean {
  const today = dayOf(now);
  if (state.box === 0) return dayOf(new Date(state.last)) < today;
  return state.due <= today;
}

/** Known: recalled correctly on three separate days, the last at least seven days after the one before. */
export function isKnown(state: ItemState | undefined): boolean {
  if (!state || state.goodDays.length < 3) return false;
  const [, b, c] = state.goodDays;
  return b !== undefined && c !== undefined && daysBetween(b, c) >= 7;
}

/** Recalled correctly on at least two separate days: enough to read a word without help, though not yet known. */
export function isRecalled(state: ItemState | undefined): boolean {
  return !!state && state.goodDays.length >= 2;
}
