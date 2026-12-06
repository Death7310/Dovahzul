// SPDX-License-Identifier: GPL-3.0-or-later
// The project's own rune drawings: each rune is a list of claw marks in a 100 by 100 box (glyphs.json, shapes.ts).
import type { RuneId } from '../types';
import { RUNE_IDS } from '../types';
import data from './glyphs.json';
import type { Mark } from './shapes';

interface GlyphFile {
  ready: boolean;
  source?: string;
  why_not_ready?: string;
  box: number;
  runes: Partial<Record<RuneId, Mark[]>>;
}
const file = data as unknown as GlyphFile;

/** True once every one of the 34 runes has a drawing. Screens show a notice while it is false. */
export const GLYPHS_READY: boolean = file.ready && RUNE_IDS.every((r) => (file.runes[r]?.length ?? 0) > 0);
/** Why the drawings are not ready, in plain words; null once they are. */
export const GLYPHS_NOTE: string | null = GLYPHS_READY ? null : (file.why_not_ready ?? 'The rune drawings are not finished.');
/** Where the drawings come from, as recorded in glyphs.json. */
export const GLYPHS_SOURCE: string | null = file.source ?? null;

export function marksOf(rune: RuneId): readonly Mark[] | null {
  const m = file.runes[rune];
  return m && m.length ? m : null;
}
