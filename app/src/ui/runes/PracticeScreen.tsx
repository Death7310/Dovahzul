// SPDX-License-Identifier: GPL-3.0-or-later
// Rune practice: see a rune and choose its letters, or the reverse. Runes come in small groups, commonest in inscriptions first.
import { useMemo, useState } from 'preact/hooks';
import { GLYPHS_READY, Rune } from '../../glyphs';
import { recordAnswer, useApp } from '../../store';
import type { RuneId } from '../../types';
import { RUNE_IDS } from '../../types';
import { GlyphNotice } from '../common/bits';
import { routeHref } from '../shell/router';

/** The order runes are introduced in: the commonest in inscriptions first, then the rest. */
export const PRACTICE_ORDER: RuneId[] = (() => {
  const first: RuneId[] = ['O', 'N', 'R', 'K', 'L', 'AH', 'D', 'AA', 'S', 'U'];
  return [...first, ...RUNE_IDS.filter((r) => !first.includes(r))];
})();
const GROUP = 5;

function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

export function PracticeScreen() {
  const { progress, setProgress } = useApp();
  const [mode, setMode] = useState<'rune-to-letters' | 'letters-to-rune'>('rune-to-letters');
  const [answer, setAnswer] = useState<RuneId | null>(null);

  // Unlock the next group once every rune of the groups so far is in box 2 or higher.
  const unlocked = useMemo(() => {
    let n = GROUP;
    while (n < PRACTICE_ORDER.length && PRACTICE_ORDER.slice(0, n).every((r) => (progress.runes[r]?.box ?? 0) >= 2)) n += GROUP;
    return PRACTICE_ORDER.slice(0, Math.min(n, PRACTICE_ORDER.length));
  }, [progress]);

  // The rune asked: the one in the lowest box; a little randomness between equals. The question is fixed for the round:
  // answering changes the progress, and that must not change the question being answered.
  const pick = (from: RuneId[]) => {
    const rnd = Math.random;
    const sorted = shuffle(from, rnd).sort((a, b) => (progress.runes[a]?.box ?? 0) - (progress.runes[b]?.box ?? 0));
    const t = sorted[0] ?? 'O';
    const others = shuffle(RUNE_IDS.filter((r) => r !== t), rnd).slice(0, 3);
    return { target: t, choices: shuffle([t, ...others], rnd) };
  };
  const [question, setQuestion] = useState(() => pick(unlocked));
  const { target, choices } = question;

  if (!GLYPHS_READY) {
    return (
      <section>
        <h1>Practice</h1>
        <p>
          <a href={routeHref({ name: 'runes' })}>← Runes</a>
        </p>
        <GlyphNotice />
        <p>Practice opens once the rune drawings are finished: with stand-in tiles there is nothing to recognise yet.</p>
      </section>
    );
  }

  const choose = (r: RuneId) => {
    if (answer !== null) return;
    setAnswer(r);
    setProgress(recordAnswer(progress, target, r === target, new Date()));
  };
  const next = () => {
    setAnswer(null);
    setQuestion(pick(unlocked));
  };
  const known = PRACTICE_ORDER.filter((r) => (progress.runes[r]?.box ?? 0) >= 3).length;

  return (
    <section>
      <h1>Practice</h1>
      <p>
        <a href={routeHref({ name: 'runes' })}>← Runes</a>
      </p>
      <div class="segmented" role="group" aria-label="Direction">
        <button type="button" aria-pressed={mode === 'rune-to-letters'} onClick={() => setMode('rune-to-letters')}>
          Rune → letters
        </button>
        <button type="button" aria-pressed={mode === 'letters-to-rune'} onClick={() => setMode('letters-to-rune')}>
          Letters → rune
        </button>
      </div>
      <p class="muted">
        Learning {unlocked.length} of 34 runes · {known} known well. Progress is kept on this device.
      </p>
      <div class="practice-card">
        {mode === 'rune-to-letters' ? (
          <p class="practice-q">
            <Rune rune={target} size="5em" label="the rune to name" />
          </p>
        ) : (
          <p class="practice-q mono big">{target.toLowerCase()}</p>
        )}
        <div class="choices">
          {choices.map((c) => {
            const state = answer === null ? '' : c === target ? ' right' : c === answer ? ' wrong' : '';
            return (
              <button key={c} type="button" class={`choice${state}`} onClick={() => choose(c)} aria-label={mode === 'rune-to-letters' ? c.toLowerCase() : `rune ${c.toLowerCase()}`}>
                {mode === 'rune-to-letters' ? <span class="mono">{c.toLowerCase()}</span> : <Rune rune={c} size="2.4em" label={null} />}
                {state === ' right' ? <span class="sr"> (correct)</span> : state === ' wrong' ? <span class="sr"> (your answer)</span> : null}
              </button>
            );
          })}
        </div>
        {answer !== null ? (
          <p role="status">
            {answer === target ? 'Right.' : `Not quite: that was ${target.toLowerCase()}.`}{' '}
            <button type="button" onClick={next}>
              Next
            </button>
          </p>
        ) : null}
      </div>
    </section>
  );
}
