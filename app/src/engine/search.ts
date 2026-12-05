// SPDX-License-Identifier: GPL-3.0-or-later
// Searching the dictionary (ARCHITECTURE.md section 5.4).
import type { DictEntry, Dictionary, SearchHit, SearchOptions } from '../types';
import { wordKey } from './key';

type Rank = SearchHit['rank'];

function rankIn(haystack: string, needle: string): Rank | null {
  const h = haystack.toLowerCase();
  if (h === needle) return 0;
  if (h.startsWith(needle)) return 1;
  const at = h.indexOf(needle);
  if (at < 0) return null;
  const before = h.charAt(at - 1);
  const after = h.charAt(at + needle.length);
  const wordChar = /[a-z0-9']/;
  return !wordChar.test(before) && !wordChar.test(after) ? 2 : 3;
}

function best(entry: DictEntry, query: string, field: 'both' | 'dragon' | 'english'): SearchHit | null {
  let hit: SearchHit | null = null;
  const offer = (matched: SearchHit['matched'], rank: Rank | null): void => {
    if (rank !== null && (hit === null || rank < hit.rank)) hit = { entry, matched, rank };
  };
  if (field !== 'english') {
    const key = wordKey(query);
    if (key !== '') {
      offer('spelling', rankIn(entry.key, key));
      offer('spelling', rankIn(entry.key.replaceAll("'", ''), key.replaceAll("'", '')));
    }
  }
  if (field !== 'dragon') {
    if (entry.meaning !== null) offer('meaning', rankIn(entry.meaning, query));
    for (const s of [...(entry.thuum?.otherSenses ?? []), ...(entry.wiki?.otherSenses ?? [])]) {
      offer('sense', rankIn(s.meaning, query));
    }
    if (entry.wiki?.wording) offer('wording', rankIn(entry.wiki.wording, query));
  }
  return hit;
}

export function searchDictionary(dict: Dictionary, query: string, options: SearchOptions = {}): SearchHit[] {
  const labels = options.labels && options.labels.length > 0 ? new Set(options.labels) : null;
  const field = options.field ?? 'both';
  const q = query.trim().toLowerCase();
  const hits: SearchHit[] = [];
  for (const entry of dict.entries) {
    if (labels && !labels.has(entry.label)) continue;
    if (q === '') {
      hits.push({ entry, matched: 'spelling', rank: 0 });
      continue;
    }
    const hit = best(entry, q, field);
    if (hit) hits.push(hit);
  }
  hits.sort((a, b) => a.rank - b.rank || (a.entry.key < b.entry.key ? -1 : a.entry.key > b.entry.key ? 1 : 0));
  return options.limit === undefined ? hits : hits.slice(0, options.limit);
}
