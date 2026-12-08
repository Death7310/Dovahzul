// SPDX-License-Identifier: GPL-3.0-or-later
// Course progress (ARCHITECTURE.md section 12): each item's schedule, the lessons finished, answers per day.
import { addDays, answer, dayOf, meet } from '../engine/schedule';
import type { CourseProgress, ItemId, ItemState, LatinHelp } from '../types';
import { STORAGE_KEYS } from '../types';
import { readJson, writeJson } from './storage';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ITEM = /^(rune:[A-Z]{1,2}|word:[a-z'-]{1,40})$/;
const KEEP_DAYS = 60;

export function emptyCourse(): CourseProgress {
  return { schema: 1, items: {}, done: {}, days: {}, latin: 'fade', updated: null };
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}

function normaliseItem(value: unknown): ItemState | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.due !== 'string' || !DAY.test(v.due) || typeof v.last !== 'string') return null;
  return {
    box: Math.min(count(v.box), 8),
    due: v.due,
    goodDays: Array.isArray(v.goodDays) ? v.goodDays.filter((d): d is string => typeof d === 'string' && DAY.test(d)).slice(-3) : [],
    reps: count(v.reps),
    lapses: count(v.lapses),
    missed: typeof v.missed === 'string' && DAY.test(v.missed) ? v.missed : null,
    last: v.last,
  };
}

/** Anything -> valid course progress: malformed records are dropped, a bad field gets its default. */
export function normaliseCourse(value: unknown): CourseProgress {
  const out = emptyCourse();
  if (typeof value !== 'object' || value === null) return out;
  const v = value as Record<string, unknown>;
  if (typeof v.updated === 'string') out.updated = v.updated;
  if (v.latin === 'fade' || v.latin === 'always' || v.latin === 'never') out.latin = v.latin as LatinHelp;
  if (typeof v.items === 'object' && v.items !== null) {
    for (const [id, raw] of Object.entries(v.items as Record<string, unknown>)) {
      const s = ITEM.test(id) ? normaliseItem(raw) : null;
      if (s) out.items[id] = s;
    }
  }
  if (typeof v.done === 'object' && v.done !== null) {
    for (const [id, when] of Object.entries(v.done as Record<string, unknown>)) if (/^\d{1,4}$/.test(id) && typeof when === 'string') out.done[id] = when;
  }
  if (typeof v.days === 'object' && v.days !== null) {
    for (const [d, n] of Object.entries(v.days as Record<string, unknown>)) if (DAY.test(d) && count(n) > 0) out.days[d] = count(n);
  }
  return out;
}

export function loadCourse(): CourseProgress {
  return normaliseCourse(readJson(STORAGE_KEYS.course));
}

export function saveCourse(course: CourseProgress): boolean {
  return writeJson(STORAGE_KEYS.course, course);
}

function tally(days: Record<string, number>, now: Date): Record<string, number> {
  const today = dayOf(now);
  const oldest = addDays(today, -KEEP_DAYS);
  const out: Record<string, number> = {};
  for (const [d, n] of Object.entries(days)) if (d > oldest) out[d] = n;
  out[today] = (out[today] ?? 0) + 1;
  return out;
}

/** Pure: the progress after one answer about an item. */
export function recordCourseAnswer(course: CourseProgress, item: ItemId, correct: boolean, now: Date): CourseProgress {
  return {
    ...course,
    items: { ...course.items, [item]: answer(course.items[item], correct, now) },
    days: tally(course.days, now),
    updated: now.toISOString(),
  };
}

/** Pure: the progress after items are met in a lesson (items already met are left as they are). */
export function meetItems(course: CourseProgress, items: readonly ItemId[], now: Date): CourseProgress {
  const next = { ...course.items };
  let changed = false;
  for (const id of items) {
    if (!next[id]) {
      next[id] = meet(now);
      changed = true;
    }
  }
  return changed ? { ...course, items: next, updated: now.toISOString() } : course;
}

/** Pure: the progress with a lesson marked finished. */
export function finishLesson(course: CourseProgress, lessonId: string, now: Date): CourseProgress {
  return { ...course, done: { ...course.done, [lessonId]: now.toISOString() }, updated: now.toISOString() };
}
