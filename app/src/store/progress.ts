// SPDX-License-Identifier: GPL-3.0-or-later
// Rune practice progress (ARCHITECTURE.md section 8).
import type { PracticeProgress, RuneId, RuneProgress } from '../types';
import { RUNE_IDS, STORAGE_KEYS } from '../types';
import { readJson, writeJson } from './storage';

const TOP_BOX = 5;

export function emptyProgress(): PracticeProgress {
  return { schema: 1, runes: {}, updated: null };
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}

/** Anything -> valid progress: unknown runes and malformed records are dropped. */
export function normaliseProgress(value: unknown): PracticeProgress {
  const out = emptyProgress();
  if (typeof value !== 'object' || value === null) return out;
  const v = value as Record<string, unknown>;
  if (typeof v.updated === 'string') out.updated = v.updated;
  if (typeof v.runes !== 'object' || v.runes === null) return out;
  const runes = v.runes as Record<string, unknown>;
  for (const id of RUNE_IDS) {
    const r = runes[id];
    if (typeof r !== 'object' || r === null) continue;
    const rec = r as Record<string, unknown>;
    if (typeof rec.last !== 'string') continue;
    const seen = count(rec.seen);
    out.runes[id] = {
      seen,
      correct: Math.min(count(rec.correct), seen),
      streak: count(rec.streak),
      box: Math.min(count(rec.box), TOP_BOX),
      last: rec.last,
    };
  }
  return out;
}

export function loadProgress(): PracticeProgress {
  return normaliseProgress(readJson(STORAGE_KEYS.progress));
}

export function saveProgress(progress: PracticeProgress): boolean {
  return writeJson(STORAGE_KEYS.progress, progress);
}

export function recordAnswer(progress: PracticeProgress, rune: RuneId, correct: boolean, now: Date): PracticeProgress {
  const before: RuneProgress = progress.runes[rune] ?? { seen: 0, correct: 0, streak: 0, box: 0, last: '' };
  const when = now.toISOString();
  const after: RuneProgress = {
    seen: before.seen + 1,
    correct: before.correct + (correct ? 1 : 0),
    streak: correct ? before.streak + 1 : 0,
    box: correct ? Math.min(before.box + 1, TOP_BOX) : 0,
    last: when,
  };
  return { schema: 1, runes: { ...progress.runes, [rune]: after }, updated: when };
}
