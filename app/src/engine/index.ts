// SPDX-License-Identifier: GPL-3.0-or-later
// The engine: pure functions, no DOM. Screens import the engine only through this file.
import type { EngineApi } from '../types';
import { analyseText, analyseToken } from './analyse';
import { buildDictionary, findStandard } from './dictionary';
import { wordKey } from './key';
import { latinToRunes, parseRuneCase, runeCaseToLatin, runesToLatin } from './runes';
import { searchDictionary } from './search';
import { units } from './units';

export {
  analyseText,
  analyseToken,
  buildDictionary,
  findStandard,
  latinToRunes,
  parseRuneCase,
  runeCaseToLatin,
  runesToLatin,
  searchDictionary,
  units,
  wordKey,
};

/** The contract check: this fails to compile if a signature drifts from EngineApi in src/types.ts. Do not remove. */
export const engine = {
  wordKey,
  units,
  latinToRunes,
  runesToLatin,
  parseRuneCase,
  runeCaseToLatin,
  buildDictionary,
  findStandard,
  analyseToken,
  analyseText,
  searchDictionary,
} satisfies EngineApi;
