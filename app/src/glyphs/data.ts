// SPDX-License-Identifier: GPL-3.0-or-later
// The project's own rune drawings: skeletons of claw strokes and dots in a 100 by 100 box (glyphs.json).
import type { RuneId } from '../types';
import data from './glyphs.json';

export interface Stroke {
  /** Start and end, in the 100 by 100 box. */
  from: [number, number];
  to: [number, number];
  /** Optional bend: a control point for a gentle curve. */
  bend?: [number, number];
  /** Width at the start and at the end (a claw scratch is thicker at one end). */
  width?: [number, number];
}
export interface Skeleton {
  strokes: Stroke[];
  dots?: [number, number][];
}

interface GlyphFile {
  ready: boolean;
  why_not_ready?: string;
  box: number;
  runes: Partial<Record<RuneId, Skeleton>>;
}
const file = data as unknown as GlyphFile;

/** True once all 34 runes are drawn from a reference. Screens show a notice while it is false. */
export const GLYPHS_READY: boolean = file.ready;
/** Why the drawings are not ready, in plain words; null once they are. */
export const GLYPHS_NOTE: string | null = file.ready ? null : (file.why_not_ready ?? 'The rune drawings are not finished.');

export function skeletonOf(rune: RuneId): Skeleton | null {
  return file.runes[rune] ?? null;
}
