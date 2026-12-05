// SPDX-License-Identifier: GPL-3.0-or-later
// One inscription, line by line in runes with the Latin letters beneath. Every word is a button that opens its explanation.
import { useMemo, useState } from 'preact/hooks';
import { analyseText } from '../../engine';
import { RuneText } from '../../glyphs';
import { useApp } from '../../store';
import type { Analysis, TextSegment } from '../../types';
import { LABEL_NAMES } from '../../types';
import { GlyphNotice, gameTextsOn } from '../common/bits';
import { routeHref } from '../shell/router';
import { NoGameTexts } from './ReadListScreen';

type Word = Extract<TextSegment, { t: 'word' }>;

function Explanation({ word, onClose }: { word: Word; onClose: () => void }) {
  const a: Analysis = word.analysis;
  return (
    <div class="explain" aria-live="polite">
      <button type="button" class="explain-close" onClick={onClose}>
        Close
      </button>
      <h2>
        {word.latin}
        {word.taught ? <span class="taught-tag"> · word of power taught here</span> : null}
      </h2>
      <p>{a.explanation}</p>
      {a.certainty === 'guess' && a.kind === 'compound' ? <p class="muted">A mechanical reading: treat it with care.</p> : null}
      {a.parts.length > 1 ? (
        <ul class="parts">
          {a.parts.map((p, i) => (
            <li key={i}>
              <span class="mono">{p.text}</span>{' '}
              {p.entry ? (
                <a href={routeHref({ name: 'word', key: p.entry.key })}>{p.entry.display}</a>
              ) : p.ending ? (
                <span>{p.ending.standard}</span>
              ) : null}
              {p.meaning ? <span class="muted"> {p.meaning}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {a.entry ? (
        <p>
          <a href={routeHref({ name: 'word', key: a.entry.key })}>Open {a.entry.display} in the dictionary</a>{' '}
          <span class="muted">({LABEL_NAMES[a.entry.label]})</span>
        </p>
      ) : null}
    </div>
  );
}

export function ReadTextScreen({ textId }: { textId: string }) {
  const { packs, dict, settings } = useApp();
  const text = packs.gameTexts?.texts.find((t) => t.id === textId);
  const analysed = useMemo(() => (text ? analyseText(text, dict) : null), [text, dict]);
  const [sel, setSel] = useState<string | null>(null);

  if (!gameTextsOn(packs, settings.showGame)) return <NoGameTexts installed={packs.gameTexts !== null} />;
  if (!text || !analysed) {
    return (
      <section>
        <h1>Inscription not found</h1>
        <p>
          <a href={routeHref({ name: 'read' })}>Back to the list</a>
        </p>
      </section>
    );
  }
  const tr = packs.wiki.texts.find((x) => x.id === text.id);
  const page = tr ? packs.wiki.pages[tr.page] : undefined;
  const selected: Word | null = (() => {
    if (sel === null) return null;
    const [li, si] = sel.split('-').map(Number);
    const seg = analysed.lines[li ?? -1]?.[si ?? -1];
    return seg && seg.t === 'word' ? seg : null;
  })();

  return (
    <article class="read">
      <p>
        <a href={routeHref({ name: 'read' })}>← All inscriptions</a>
      </p>
      <h1>{text.shout ?? 'A word wall in a book'}</h1>
      <p class="muted">
        {text.teaches.length ? `Teaches ${text.teaches.join(', ')}. ` : ''}
        {text.location ?? ''}
        {text.game ? ` (${text.game})` : ''}
        {text.seenInPlay === false ? ' Found only in the game files.' : ''}
      </p>
      <GlyphNotice />
      <p class="muted">Tap or select a word to see what it means. Words of power taught by this wall are marked with a line above.</p>
      <div class="inscription">
        {analysed.lines.map((line, li) => (
          <p class="ins-line" key={li}>
            {line.map((seg, si) => {
              if (seg.t === 'sep') return seg.text.trim() ? <span key={si} class="ins-sep">{seg.text.trim()}</span> : <span key={si} class="ins-gap" />;
              const id = `${li}-${si}`;
              const unknown = seg.analysis.kind === 'unknown';
              return (
                <button
                  key={si}
                  type="button"
                  class={`ins-word${seg.taught ? ' taught' : ''}${unknown ? ' unknown' : ''}`}
                  aria-pressed={sel === id}
                  aria-label={`${seg.latin}${seg.taught ? ', word of power' : ''}${unknown ? ', not yet explained' : ''}`}
                  onClick={() => setSel(sel === id ? null : id)}
                >
                  <RuneText tokens={seg.runes} label={seg.latin} size="1.6em" />
                  <span class="ins-latin" aria-hidden="true">
                    {seg.latin}
                  </span>
                </button>
              );
            })}
          </p>
        ))}
      </div>
      {selected ? <Explanation word={selected} onClose={() => setSel(null)} /> : null}
      {text.latin ? (
        <section>
          <h2>The book's own letters</h2>
          {text.latin.map((l, i) => (
            <p key={i} class="mono">
              {l}
            </p>
          ))}
          <p class="muted">The runes above are the inscription as the book draws it; the book's Latin-letter text differs in places.</p>
        </section>
      ) : null}
      {tr ? (
        <section>
          <h2>Translation</h2>
          {tr.translation.map((l, i) => (
            <p key={i} class="translation">
              {l}
            </p>
          ))}
          <p class="credit">
            {tr.givenByGame
              ? 'This translation is given in the game itself (in the book). '
              : "This translation is the work of the Unofficial Elder Scrolls Pages' editors, not of the game. "}
            Words in brackets are added for English. Source: {page ? `UESP, "${page.title}", revision ${page.revid}` : tr.source} (CC BY-SA
            2.5).
          </p>
        </section>
      ) : null}
      <p class="muted">{packs.gameTexts?.notice}</p>
    </article>
  );
}
