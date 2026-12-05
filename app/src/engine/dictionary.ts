// SPDX-License-Identifier: GPL-3.0-or-later
// Joining the packs into one dictionary (ARCHITECTURE.md section 4.7).
import type {
  ContentSwitches,
  DictEntry,
  Dictionary,
  LoadedPacks,
  StandardMatch,
  WordKey,
} from '../types';
import { wordKey } from './key';

function byKeyOrder(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function ownMeaning(e: DictEntry): string | null {
  switch (e.project.meaningFrom) {
    case 'thuum':
      return e.thuum?.definition ?? null;
    case 'wiki':
      return e.wiki?.wording ?? null;
    case 'project':
      return e.project.meaning;
    default:
      return null;
  }
}

export function buildDictionary(packs: LoadedPacks, switches: ContentSwitches): Dictionary {
  const thuum = new Map(packs.thuum.words.map((w) => [w.key, w] as const));
  const wiki = new Map(packs.wiki.words.map((w) => [w.key, w] as const));
  const coined = new Map(packs.project.coined.map((w) => [w.key, w] as const));

  const byKey = new Map<WordKey, DictEntry>();
  for (const p of packs.project.entries) {
    const on = p.content === 'project' ? switches.showProject : switches.showGame;
    if (!on) continue;
    byKey.set(p.key, {
      key: p.key,
      display: p.display,
      kind: p.kind,
      label: p.label,
      content: p.content,
      meaning: null,
      meaningFrom: null,
      wordClass: null,
      variants: [],
      forms: [],
      project: p,
      thuum: thuum.get(p.key) ?? null,
      wiki: wiki.get(p.key) ?? null,
      coined: coined.get(p.key) ?? null,
    });
  }

  for (const e of byKey.values()) {
    e.meaning = ownMeaning(e);
    e.meaningFrom = e.meaning === null ? null : e.project.meaningFrom;
    e.wordClass = e.thuum?.wordClass ?? e.project.wordClass;
  }

  for (const e of byKey.values()) {
    if (e.kind === 'variant' && e.project.variantOf !== null) {
      const standard = byKey.get(e.project.variantOf);
      if (standard) {
        standard.variants.push(e.key);
        e.meaning = standard.meaning;
        e.meaningFrom = standard.meaningFrom;
        e.wordClass = standard.wordClass ?? e.wordClass;
      }
    }
    if (e.kind === 'recorded_form' && e.project.parts) {
      for (const part of e.project.parts) {
        if (part.key === null || part.key === e.key) continue;
        const base = byKey.get(part.key);
        if (base && !base.forms.includes(e.key)) base.forms.push(e.key);
      }
    }
  }

  const entries = [...byKey.values()].sort((a, b) => byKeyOrder(a.key, b.key));
  const withoutApostrophe = new Map<string, WordKey>();
  for (const e of entries) {
    e.variants.sort(byKeyOrder);
    e.forms.sort(byKeyOrder);
    if (e.key.includes("'") && e.kind !== 'variant') {
      const bare = e.key.replaceAll("'", '');
      if (!byKey.has(bare) && !withoutApostrophe.has(bare)) withoutApostrophe.set(bare, e.key);
    }
  }
  const names = new Map<string, string>();
  if (switches.showGame) for (const n of packs.wiki.names ?? []) if (!byKey.has(n.token)) names.set(n.token, n.note);
  return { entries, byKey, endings: packs.project.endings, withoutApostrophe, names };
}

export function findStandard(spelling: string, dict: Dictionary): StandardMatch | null {
  const key = wordKey(spelling);
  const direct = dict.byKey.get(key);
  if (direct) {
    if (direct.kind !== 'variant') return { entry: direct, via: 'exact', variant: null };
    const standard = direct.project.variantOf === null ? undefined : dict.byKey.get(direct.project.variantOf);
    return standard && standard.kind !== 'variant' ? { entry: standard, via: 'variant', variant: direct } : null;
  }
  const withApostrophe = dict.withoutApostrophe.get(key);
  const standard = withApostrophe === undefined ? undefined : dict.byKey.get(withApostrophe);
  return standard ? { entry: standard, via: 'no_apostrophe', variant: null } : null;
}
