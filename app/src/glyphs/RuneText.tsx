// SPDX-License-Identifier: GPL-3.0-or-later
// A run of rune text with one accessible name for the whole.
import type { RuneTextProps } from '../types';
import { Rune } from './Rune';

export function RuneText({ tokens, label, size = '1em', class: className }: RuneTextProps) {
  return (
    <span class={className ? `rune-text ${className}` : 'rune-text'} role="img" aria-label={label}>
      {tokens.map((tok, i) => {
        switch (tok.t) {
          case 'rune':
            return <Rune key={i} rune={tok.rune} size={size} label={null} />;
          case 'break':
            return <span key={i} class="rune-break" aria-hidden="true" style="display:inline-block;width:0.15em" />;
          case 'space':
            return <span key={i} class="rune-space" aria-hidden="true" style="display:inline-block;width:0.6em" />;
          case 'newline':
            return <br key={i} aria-hidden="true" />;
          case 'other':
            return (
              <span key={i} class="rune-other" aria-hidden="true">
                {tok.text}
              </span>
            );
        }
      })}
    </span>
  );
}
