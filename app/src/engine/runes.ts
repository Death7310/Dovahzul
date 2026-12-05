// SPDX-License-Identifier: GPL-3.0-or-later
// Latin letters <-> rune tokens, and the wiki's rune-case (ARCHITECTURE.md section 5.2).
import type { RuneId, RuneToken } from '../types';

const PAIRS: Readonly<Record<string, RuneId>> = {
  aa: 'AA', ah: 'AH', ei: 'EI', ey: 'EY', ii: 'II', ir: 'IR', oo: 'OO', uu: 'UU', ur: 'UR',
};
/** The 25 one-letter runes. The letter c has none. */
const SINGLES: ReadonlySet<string> = new Set('ABDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));
const APOSTROPHES = /[‘’ʼ`´]/g;

function isLetter(ch: string): boolean {
  return ch.length === 1 && ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z'));
}

function pushSpace(out: RuneToken[]): void {
  const last = out[out.length - 1];
  if (last && last.t !== 'space' && last.t !== 'newline') out.push({ t: 'space' });
}

export function latinToRunes(text: string): RuneToken[] {
  const s = text.normalize('NFC').toLowerCase().replace(APOSTROPHES, "'").replace(/\r\n?/g, '\n');
  const out: RuneToken[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s.charAt(i);
    if (ch === '\n') {
      if (out[out.length - 1]?.t === 'space') out.pop();
      out.push({ t: 'newline' });
      i += 1;
    } else if (/\s/.test(ch)) {
      pushSpace(out);
      i += 1;
    } else if (ch === "'" && isLetter(s.charAt(i - 1)) && isLetter(s.charAt(i + 1))) {
      out.push({ t: 'break' });
      i += 1;
    } else {
      const pair = PAIRS[s.slice(i, i + 2)];
      if (pair) {
        out.push({ t: 'rune', rune: pair });
        i += 2;
      } else {
        const up = ch.toUpperCase();
        if (SINGLES.has(up)) out.push({ t: 'rune', rune: up as RuneId });
        else out.push({ t: 'other', text: ch });
        i += 1;
      }
    }
  }
  if (out[out.length - 1]?.t === 'space') out.pop();
  return out;
}

export function runesToLatin(tokens: readonly RuneToken[]): string {
  let out = '';
  let prev: RuneToken | undefined;
  for (const tok of tokens) {
    switch (tok.t) {
      case 'rune':
        // Two separate U runes, or two separate I runes, in a row are a break in the voice.
        if ((tok.rune === 'U' || tok.rune === 'I') && prev?.t === 'rune' && prev.rune === tok.rune) out += "'";
        out += tok.rune.toLowerCase();
        break;
      case 'break':
        out += "'";
        break;
      case 'space':
        out += ' ';
        break;
      case 'newline':
        out += '\n';
        break;
      case 'other':
        out += tok.text;
        break;
    }
    prev = tok;
  }
  return out;
}

export function parseRuneCase(text: string): RuneToken[] {
  const s = text.replace(/\r\n?/g, '\n');
  const out: RuneToken[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s.charAt(i);
    if (ch === '\n') {
      if (out[out.length - 1]?.t === 'space') out.pop();
      out.push({ t: 'newline' });
      i += 1;
    } else if (/\s/.test(ch)) {
      pushSpace(out);
      i += 1;
    } else if (ch >= 'A' && ch <= 'Z') {
      if (SINGLES.has(ch)) out.push({ t: 'rune', rune: ch as RuneId });
      else out.push({ t: 'other', text: ch });
      i += 1;
    } else if (ch >= 'a' && ch <= 'z') {
      const pair = PAIRS[s.slice(i, i + 2)];
      if (pair) {
        out.push({ t: 'rune', rune: pair });
        i += 2;
      } else {
        const up = ch.toUpperCase();
        if (SINGLES.has(up)) out.push({ t: 'rune', rune: up as RuneId, stray: true });
        else out.push({ t: 'other', text: ch });
        i += 1;
      }
    } else if (ch === "'") {
      out.push({ t: 'break' });
      i += 1;
    } else {
      out.push({ t: 'other', text: ch });
      i += 1;
    }
  }
  if (out[out.length - 1]?.t === 'space') out.pop();
  return out;
}

export function runeCaseToLatin(text: string): string {
  return text.toLowerCase();
}
