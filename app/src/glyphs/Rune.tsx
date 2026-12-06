// SPDX-License-Identifier: GPL-3.0-or-later
// One rune, drawn from the project's own claw marks (glyphs.json, shapes.ts). Never from a font.
// A rune with no drawing is shown as a marked stand-in: a dashed tile holding its Latin letters.
import type { RuneProps } from '../types';
import { marksOf } from './data';
import { markPath } from './shapes';

export function Rune({ rune, size = '1em', label, class: className }: RuneProps) {
  // The accessible name: the Latin letters unless the caller gives another; null hides the rune.
  const name = label === undefined ? rune.toLowerCase() : label;
  const a11y =
    name === null ? { 'aria-hidden': true as const } : { role: 'img' as const, 'aria-label': name };
  const marks = marksOf(rune);
  if (marks) {
    return (
      <svg
        class={className ? `rune ${className}` : 'rune'}
        data-rune={rune}
        viewBox="0 0 100 100"
        style={`height:${size};width:${size};vertical-align:-0.15em`}
        focusable="false"
        {...a11y}
      >
        <path d={marks.map(markPath).join('')} fill="currentColor" />
      </svg>
    );
  }
  const wide = rune.length > 1;
  const w = wide ? 120 : 84;
  return (
    <svg
      class={className ? `rune rune-standin ${className}` : 'rune rune-standin'}
      data-rune={rune}
      data-standin="true"
      viewBox={`0 0 ${w} 100`}
      style={`height:${size};width:auto;vertical-align:-0.15em`}
      focusable="false"
      {...a11y}
    >
      <rect x="4" y="4" width={w - 8} height="92" rx="8" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="10 7" />
      <text x={w / 2} y="66" text-anchor="middle" font-size="46" font-family="system-ui, sans-serif" font-weight="600" fill="currentColor">
        {rune.toLowerCase()}
      </text>
    </svg>
  );
}
