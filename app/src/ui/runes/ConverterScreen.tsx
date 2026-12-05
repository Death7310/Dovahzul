// SPDX-License-Identifier: GPL-3.0-or-later
// The converter: type Latin letters and see runes; or pick runes and get letters. Follows the standard-spelling rules.
import { useMemo, useState } from 'preact/hooks';
import { latinToRunes, runesToLatin } from '../../engine';
import { Rune, RuneText } from '../../glyphs';
import type { RuneToken } from '../../types';
import { RUNE_IDS } from '../../types';
import { GlyphNotice } from '../common/bits';
import { routeHref } from '../shell/router';

export function ConverterScreen() {
  const [latin, setLatin] = useState("Zu'u tinvaak dovah");
  const [picked, setPicked] = useState<RuneToken[]>([]);
  const tokens = useMemo(() => latinToRunes(latin), [latin]);
  const noRune = useMemo(() => [...new Set(tokens.filter((t) => t.t === 'other').map((t) => (t.t === 'other' ? t.text : '')))].filter((x) => x.trim()), [tokens]);
  const pickedLatin = runesToLatin(picked);

  return (
    <section>
      <h1>Converter</h1>
      <p>
        <a href={routeHref({ name: 'runes' })}>← Runes</a>
      </p>
      <GlyphNotice />
      <h2>Letters to runes</h2>
      <label class="field">
        <span>Type in Latin letters</span>
        <textarea rows={2} value={latin} autocapitalize="off" spellcheck={false} onInput={(ev) => setLatin((ev.currentTarget as HTMLTextAreaElement).value)} />
      </label>
      <p class="runes-big converter-out">
        <RuneText tokens={tokens} label={latin.toLowerCase()} size="2.2em" />
      </p>
      {noRune.length ? <p class="muted">No rune for: {noRune.join(' ')} (shown as written).</p> : null}
      <p class="muted">
        Pairs such as aa, ah, ei, ey, ii, ir, oo, uu and ur are one rune each. An apostrophe between two u's (thu'um), or in the endings -i'i
        and -i'il, marks a break: it is written as two separate runes side by side.
      </p>

      <h2>Runes to letters</h2>
      <div class="rune-pad" role="group" aria-label="Pick runes">
        {RUNE_IDS.map((r) => (
          <button key={r} type="button" class="pad-key" onClick={() => setPicked([...picked, { t: 'rune', rune: r }])}>
            <Rune rune={r} size="1.8em" label={null} />
            <span class="pad-label">{r.toLowerCase()}</span>
          </button>
        ))}
        <button type="button" class="pad-key" onClick={() => setPicked([...picked, { t: 'space' }])}>
          space
        </button>
        <button type="button" class="pad-key" onClick={() => setPicked(picked.slice(0, -1))} disabled={picked.length === 0}>
          ⌫ back
        </button>
        <button type="button" class="pad-key" onClick={() => setPicked([])} disabled={picked.length === 0}>
          clear
        </button>
      </div>
      <p class="runes-big">
        {picked.length ? <RuneText tokens={picked} label={pickedLatin} size="2em" /> : <span class="muted">Pick runes above.</span>}
      </p>
      <p>
        Letters: <output class="mono">{pickedLatin || '—'}</output>
      </p>
      <p class="muted">Two separate U runes in a row, or two separate I runes, are read as a break and written with an apostrophe.</p>
    </section>
  );
}
