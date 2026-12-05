// SPDX-License-Identifier: GPL-3.0-or-later
// One rune, drawn from the project's own skeletons (glyphs.json). Never from a font.
// A rune with no drawing yet is shown as a marked stand-in: a dashed tile holding its Latin letters.
import type { RuneProps } from '../types';
import { skeletonOf, type Stroke } from './data';

/** A claw scratch: a tapered shape along a straight or gently curved line. */
function scratchPath(s: Stroke): string {
  const [x1, y1] = s.from;
  const [x2, y2] = s.to;
  const [w1, w2] = s.width ?? [9, 3];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const [cx, cy] = s.bend ?? [(x1 + x2) / 2, (y1 + y2) / 2];
  const wm = (w1 + w2) / 2;
  const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return [
    `M${p(x1 + (nx * w1) / 2, y1 + (ny * w1) / 2)}`,
    `Q${p(cx + (nx * wm) / 2, cy + (ny * wm) / 2)} ${p(x2 + (nx * w2) / 2, y2 + (ny * w2) / 2)}`,
    `L${p(x2 - (nx * w2) / 2, y2 - (ny * w2) / 2)}`,
    `Q${p(cx - (nx * wm) / 2, cy - (ny * wm) / 2)} ${p(x1 - (nx * w1) / 2, y1 - (ny * w1) / 2)}`,
    'Z',
  ].join(' ');
}

export function Rune({ rune, size = '1em', label, class: className }: RuneProps) {
  // The accessible name: the Latin letters unless the caller gives another; null hides the rune.
  const name = label === undefined ? rune.toLowerCase() : label;
  const a11y =
    name === null ? { 'aria-hidden': true as const } : { role: 'img' as const, 'aria-label': name };
  const skeleton = skeletonOf(rune);
  if (skeleton) {
    return (
      <svg
        class={className ? `rune ${className}` : 'rune'}
        data-rune={rune}
        viewBox="0 0 100 100"
        style={`height:${size};width:${size};vertical-align:-0.15em`}
        focusable="false"
        {...a11y}
      >
        {skeleton.strokes.map((s, i) => (
          <path key={i} d={scratchPath(s)} fill="currentColor" />
        ))}
        {(skeleton.dots ?? []).map(([x, y], i) => (
          <circle key={`d${i}`} cx={x} cy={y} r="6" fill="currentColor" />
        ))}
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
