// SPDX-License-Identifier: GPL-3.0-or-later
// Explaining the words of a text (ARCHITECTURE.md section 5.3).
// Order of attempts: the dictionary (word, variant, recorded form, name); one or two endings by rule;
// the prefix vo-; a hyphenated pair; a name the wiki reads; a mechanical cut into dictionary words (marked as a guess).
// Nothing is ever guessed silently: a token none of these explain is 'unknown'.
import type {
  AnalysedText,
  Analysis,
  AnalysisPart,
  DictEntry,
  Dictionary,
  EndingRule,
  GameText,
  StandardMatch,
  TextSegment,
} from '../types';
import { findStandard } from './dictionary';
import { wordKey } from './key';
import { parseRuneCase } from './runes';

/** The first sense of a meaning, for use inside a sentence. */
function gloss(meaning: string | null): string | null {
  if (meaning === null) return null;
  const first = meaning.split(' | ')[0] ?? meaning;
  return first.trim();
}

function said(e: DictEntry): string {
  return e.display.toLowerCase();
}

function wordPart(text: string, e: DictEntry): AnalysisPart {
  return { text, role: 'word', entry: e, ending: null, meaning: gloss(e.meaning) };
}

function endingPart(text: string, rule: EndingRule): AnalysisPart {
  const role = rule.position === 'prefix' ? 'prefix' : rule.position === 'linker' ? 'linker' : 'ending';
  return { text, role, entry: null, ending: rule, meaning: rule.meaning };
}

function means(e: DictEntry): string {
  const g = gloss(e.meaning);
  return g === null ? 'no meaning is recorded' : `"${g}"`;
}

function unknown(token: string): Analysis {
  return {
    token,
    kind: 'unknown',
    entry: null,
    standard: null,
    parts: [],
    certainty: 'guess',
    explanation: `"${token}" is not yet explained: it is not in the dictionary, and no recorded rule accounts for it.`,
  };
}

/** A word that may carry endings: real words, names and recorded forms; never a reserved word or a variant. */
function stemMatch(stem: string, dict: Dictionary): StandardMatch | null {
  if (stem.length < 2) return null;
  const m = findStandard(stem, dict);
  if (!m) return null;
  if (m.entry.kind === 'reserved' || m.entry.kind === 'affix') return null;
  return m;
}

function directAnalysis(token: string, m: StandardMatch): Analysis {
  const e = m.entry;
  const standard = wordKey(e.display) === token ? null : said(e);
  if (m.via === 'variant') {
    const basis = m.variant?.project.variantBasis;
    return {
      token, kind: 'variant', entry: e, standard, parts: [wordPart(token, e)], certainty: 'recorded',
      explanation: `"${token}" is a recorded spelling of ${e.display}, which means ${means(e)}.${basis ? ` (${basis}.)` : ''}`,
    };
  }
  if (m.via === 'no_apostrophe') {
    return {
      token, kind: 'variant', entry: e, standard, parts: [wordPart(token, e)], certainty: 'recorded',
      explanation: `${e.display}, written here without its apostrophe. It means ${means(e)}. The apostrophe marks a short break in the voice.`,
    };
  }
  if (e.kind === 'name') {
    return {
      token, kind: 'name', entry: e, standard, parts: [wordPart(token, e)], certainty: 'recorded',
      explanation: e.meaning ? `${e.display} is a name: ${gloss(e.meaning)}.` : `${e.display} is a name.`,
    };
  }
  if (e.kind === 'reserved') {
    return {
      token, kind: 'word', entry: e, standard, parts: [wordPart(token, e)], certainty: 'recorded',
      explanation: `${e.display} is a word from a later game whose meaning is not recorded. The project gives it none.`,
    };
  }
  if (e.kind === 'recorded_form') {
    const parts = e.project.parts ?? [];
    const how = parts.length ? ` It is made of ${parts.map((p) => p.text).join(' + ')}.` : '';
    const meaning = e.meaning ? ` It means "${gloss(e.meaning)}".` : ' No meaning is recorded for it.';
    // A recorded form with -ii or -iil has the standard spelling -i'i or -i'il (grammar ruling G07).
    let std = standard;
    const last = parts[parts.length - 1];
    const base = parts.slice(0, -1).map((p) => p.text.replace(/^-/, '')).join('');
    if (parts.length >= 2 && last && (last.ending === 'poss-his' || last.ending === 'poss-your') && token === base + last.text.replace(/^-/, '')) {
      const tail = last.ending === 'poss-his' ? 'i' : 'il';
      std = base.endsWith('ii') ? `${base}'${tail}` : `${base}i'${tail}`;
    }
    const stdNote = std && std !== token ? ` The standard spelling is ${std}.` : '';
    return {
      token, kind: 'recorded_form', entry: e, standard: std && std !== token ? std : null, parts: [wordPart(token, e)], certainty: 'recorded',
      explanation: `${e.display} is a recorded form.${how}${meaning}${stdNote}`,
    };
  }
  return {
    token, kind: 'word', entry: e, standard, parts: [wordPart(token, e)], certainty: 'recorded',
    explanation: e.meaning ? `${e.display} means ${means(e)}.` : `${e.display} is in the dictionary, but no meaning is recorded for it.`,
  };
}

interface Cut {
  stem: string;
  rule: EndingRule;
  /** The ending as written in the token. */
  written: string;
  /** The standard spelling of stem + ending. */
  standard: (stemDisplay: string) => string;
}

/** Every way the token can be cut into a stem and one ending, longest ending first. */
function suffixCuts(token: string, dict: Dictionary): Cut[] {
  const cuts: Cut[] = [];
  for (const rule of dict.endings) {
    if (rule.position !== 'suffix') continue;
    if (rule.pattern === 'double-last-letter-e') {
      // sille = sil + l + e: the last letter of the stem doubled, then e.
      const n = token.length;
      if (n >= 4 && token.endsWith('e') && token.charAt(n - 2) === token.charAt(n - 3)) {
        const stem = token.slice(0, n - 2);
        cuts.push({ stem, rule, written: token.slice(n - 2), standard: (s) => `${s}${s.slice(-1)}e` });
      }
      continue;
    }
    for (const w of rule.written) {
      if (token.length > w.length + 1 && token.endsWith(w)) {
        const stem = token.slice(0, token.length - w.length);
        const std = rule.standard.replace(/^-/, '');
        cuts.push({ stem, rule, written: w, standard: (s) => `${s}${std}` });
      }
    }
    if (rule.id === 'poss-your' && token.endsWith('iil')) {
      // After a stem ending in ii the game writes only -l: ziil is zii + your. Standard: zii'il.
      const stem = token.slice(0, -1);
      if (stem.endsWith('ii')) cuts.push({ stem, rule, written: 'l', standard: (s) => `${s}'il` });
    }
  }
  cuts.sort((a, b) => b.written.length - a.written.length);
  return cuts;
}

function ruleById(dict: Dictionary, id: string): EndingRule | undefined {
  return dict.endings.find((r) => r.id === id);
}

function inflected(token: string, dict: Dictionary): Analysis | null {
  for (const cut of suffixCuts(token, dict)) {
    // "-a" for "to" only on a verb, so that ordinary words in -a are not cut.
    const tryStem = (stem: string): StandardMatch | null => {
      const m = stemMatch(stem, dict);
      if (!m) return null;
      if (cut.rule.id === 'to-a' && m.entry.wordClass !== 'verb') return null;
      // The plural is for things: not on small grammar words.
      if (cut.rule.id === 'plural' && ['pronoun', 'preposition', 'conjunction', 'article', 'interjection', 'prefix'].includes(m.entry.wordClass ?? '')) return null;
      return m;
    };
    let m = tryStem(cut.stem);
    let inner: Cut | null = null;
    if (!m && cut.rule.id !== 'plural') {
      // Two endings: a plural, then a possessive (sillesei-like forms).
      for (const c2 of suffixCuts(cut.stem, dict)) {
        if (c2.rule.id !== 'plural') continue;
        const m2 = stemMatch(c2.stem, dict);
        if (m2) {
          m = m2;
          inner = c2;
          break;
        }
      }
    }
    if (!m) continue;
    const e = m.entry;
    const stemText = inner ? inner.stem : cut.stem;
    const parts: AnalysisPart[] = [wordPart(stemText, e)];
    if (inner) parts.push(endingPart(inner.written, inner.rule));
    parts.push(endingPart(cut.written, cut.rule));
    const stemStd = said(e);
    let standard = inner ? cut.standard(inner.standard(stemStd)) : cut.standard(stemStd);
    if (standard === token) standard = token;
    const via = m.via === 'variant' ? ` (${stemText} is a recorded spelling of ${e.display})` : '';
    const g = gloss(e.meaning);
    const base = `${stemStd}${g ? ` (${g})` : ''}`;
    let explanation: string;
    if (cut.rule.id === 'plural' && !inner) {
      explanation = `${token}: more than one ${base}${via}. The plural doubles the last letter and adds e.`;
    } else if (inner) {
      explanation = `${token}: more than one ${base}${via}, with the ending ${cut.rule.standard} (${cut.rule.meaning}).`;
    } else {
      explanation = `${token}: ${base}${via} with the ending ${cut.rule.standard} (${cut.rule.meaning}).`;
    }
    if (standard !== token) explanation += ` The standard spelling is ${standard}.`;
    if (!cut.rule.taught) explanation += ' This ending is recognised in game text but not taught for new sentences.';
    return {
      token, kind: 'inflected', entry: e, standard: standard === token ? null : standard, parts, certainty: 'rule', explanation,
    };
  }
  return null;
}

function prefixed(token: string, dict: Dictionary): Analysis | null {
  for (const rule of dict.endings) {
    if (rule.position !== 'prefix') continue;
    for (const w of rule.written) {
      if (!token.startsWith(w) || token.length < w.length + 2) continue;
      const rest = token.slice(w.length);
      const m = stemMatch(rest, dict);
      const sub = m ? null : inflected(rest, dict);
      const e = m?.entry ?? sub?.entry ?? null;
      if (!e) continue;
      const parts: AnalysisPart[] = [endingPart(w, rule), ...(sub ? sub.parts : [wordPart(rest, e)])];
      const restText = sub ? sub.explanation.replace(/^[^:]*:\s*/, '') : `${said(e)}${gloss(e.meaning) ? ` (${gloss(e.meaning)})` : ''}`;
      return {
        token, kind: 'prefixed', entry: e, standard: null, parts, certainty: 'rule',
        explanation: `${token}: the prefix ${rule.standard} (${rule.meaning}) on ${restText}`.replace(/\.?$/, '.'),
      };
    }
  }
  return null;
}

/** A mechanical cut into two or three dictionary words, with se allowed between them. A guess, and said to be one. */
function compound(token: string, dict: Dictionary): Analysis | null {
  const n = token.length;
  if (n < 5) return null;
  const linker = ruleById(dict, 'linker-se');
  // best[i]: the fewest parts covering token.slice(0, i).
  const best: (AnalysisPart[] | null)[] = new Array<AnalysisPart[] | null>(n + 1).fill(null);
  best[0] = [];
  for (let i = 0; i < n; i += 1) {
    const sofar = best[i];
    if (!sofar) continue;
    for (let j = n; j >= i + 2; j -= 1) {
      const piece = token.slice(i, j);
      let part: AnalysisPart | null = null;
      if (piece === 'se' && linker && i > 0 && j < n) part = endingPart(piece, linker);
      else {
        const m = stemMatch(piece, dict);
        if (m && m.entry.kind !== 'name' && m.entry.meaning !== null && piece.length >= 2) part = wordPart(piece, m.entry);
      }
      if (!part) continue;
      const next = [...sofar, part];
      const cur = best[j];
      if (cur === null || cur === undefined || next.length < cur.length) best[j] = next;
    }
  }
  const parts = best[n];
  if (!parts) return null;
  const words = parts.filter((p) => p.role === 'word');
  if (words.length < 2 || words.length > 3) return null;
  const shown = parts.map((p) => (p.role === 'linker' ? 'se (of)' : `${p.text}${p.meaning ? ` (${p.meaning})` : ''}`)).join(' + ');
  return {
    token, kind: 'compound', entry: null, standard: null, parts, certainty: 'guess',
    explanation: `"${token}" is not in the dictionary as one word. It can be read as ${shown}. This is a mechanical reading, not a recorded one.`,
  };
}

export function analyseToken(token: string, dict: Dictionary): Analysis {
  const written = wordKey(token);
  if (written === '' || !/[a-z]/.test(written)) return unknown(written);
  try {
    const m = findStandard(written, dict);
    if (m) return directAnalysis(written, m);

    if (written.includes('-')) {
      const pieces = written.split('-').filter(Boolean);
      const subs = pieces.map((p) => analyseToken(p, dict));
      if (subs.every((a) => a.kind !== 'unknown')) {
        return {
          token: written, kind: 'compound', entry: null, standard: null, parts: subs.flatMap((a) => a.parts), certainty: 'rule',
          explanation: `${written}: ${subs.map((a) => a.explanation.replace(/\s+$/, '')).join(' ')}`,
        };
      }
    }

    const inf = inflected(written, dict);
    if (inf) return inf;
    const pre = prefixed(written, dict);
    if (pre) return pre;

    const nameNote = dict.names.get(written);
    if (nameNote !== undefined) {
      return {
        token: written, kind: 'name', entry: null, standard: null,
        parts: [{ text: written, role: 'word', entry: null, ending: null, meaning: null }],
        certainty: 'recorded',
        explanation: `"${written}" is ${nameNote}. The dictionary does not list it.`,
      };
    }

    const comp = compound(written, dict);
    if (comp) return comp;
  } catch {
    // Never throw: fall through to unknown.
  }
  return unknown(written);
}

/** A run of letters and apostrophes is a word; hyphens, spaces and marks separate words. */
const WORD_OR_GAP = /[A-Za-z']+|[^A-Za-z']+/g;

function analyseLine(line: string, text: GameText, dict: Dictionary): TextSegment[] {
  const pieces = line.match(WORD_OR_GAP) ?? [];
  const out: TextSegment[] = [];
  for (let i = 0; i < pieces.length; i += 1) {
    let written = pieces[i] ?? '';
    if (!/[A-Za-z]/.test(written)) {
      out.push({ t: 'sep', text: written, runes: parseRuneCase(written) });
      continue;
    }
    // Two words joined by a hyphen that are one dictionary entry stay one segment.
    const next = pieces[i + 2];
    if (pieces[i + 1] === '-' && next !== undefined && dict.byKey.has(wordKey(`${written}-${next}`))) {
      written = `${written}-${next}`;
      i += 2;
    }
    out.push({
      t: 'word',
      written,
      latin: written.toLowerCase(),
      runes: parseRuneCase(written),
      analysis: analyseToken(written.toLowerCase(), dict),
      taught: text.highlighted.includes(written),
    });
  }
  return out;
}

export function analyseText(text: GameText, dict: Dictionary): AnalysedText {
  return { id: text.id, lines: text.runeCase.map((line) => analyseLine(line, text, dict)) };
}
