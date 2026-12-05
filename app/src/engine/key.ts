// SPDX-License-Identifier: GPL-3.0-or-later
// The word key: one rule, used by the packs and the engine alike (ARCHITECTURE.md section 3).
import type { WordKey } from '../types';

/** Curly and slanted apostrophes that count as the plain one. */
const APOSTROPHES = /[‘’ʼ`´]/g;

export function wordKey(spelling: string): WordKey {
  return spelling
    .normalize('NFC')
    .toLowerCase()
    .replace(APOSTROPHES, "'")
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z'-]/g, '');
}
