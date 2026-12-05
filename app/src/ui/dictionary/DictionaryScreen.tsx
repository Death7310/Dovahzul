// SPDX-License-Identifier: GPL-3.0-or-later
// The dictionary: search by dragon word or English meaning as you type; filter by label.
import { useMemo, useState } from 'preact/hooks';
import { searchDictionary } from '../../engine';
import { useApp } from '../../store';
import type { Label } from '../../types';
import { LABEL_NAMES, LABELS } from '../../types';
import { LabelBadge } from '../common/bits';
import { navigate, routeHref } from '../shell/router';

const PAGE = 100;

export function DictionaryScreen({ q, label }: { q: string; label: Label | null }) {
  const { dict, settings } = useApp();
  const [shown, setShown] = useState(PAGE);
  const hits = useMemo(() => searchDictionary(dict, q, { labels: label ? [label] : [] }), [dict, q, label]);
  const present = useMemo(() => LABELS.filter((l) => dict.entries.some((e) => e.label === l)), [dict]);

  const set = (next: { q?: string; label?: Label | null }) => {
    setShown(PAGE);
    navigate({ name: 'dictionary', q: next.q ?? q, label: next.label === undefined ? label : next.label }, true);
  };

  return (
    <section>
      <h1>Dictionary</h1>
      {!settings.showGame || !settings.showProject ? (
        <p class="note">
          {!settings.showGame ? "The game's own content is switched off: only this project's additions are shown." : "This project's additions are switched off: coined words are hidden."}{' '}
          <a href={routeHref({ name: 'settings' })}>Settings</a>
        </p>
      ) : null}
      <div class="search-row">
        <label class="field">
          <span>Search a dragon word or an English meaning</span>
          <input
            type="search"
            value={q}
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
            onInput={(ev) => set({ q: (ev.currentTarget as HTMLInputElement).value })}
          />
        </label>
        <label class="field">
          <span>Show</span>
          <select value={label ?? ''} onChange={(ev) => set({ label: ((ev.currentTarget as HTMLSelectElement).value || null) as Label | null })}>
            <option value="">All labels</option>
            {present.map((l) => (
              <option key={l} value={l}>
                {LABEL_NAMES[l]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p class="count" role="status" aria-live="polite">
        {hits.length === 0 ? 'No words found.' : hits.length === 1 ? '1 word' : `${hits.length} words`}
      </p>
      <ul class="word-list">
        {hits.slice(0, shown).map(({ entry }) => (
          <li key={entry.key}>
            <a href={routeHref({ name: 'word', key: entry.key })}>
              <span class="w-display">{entry.display}</span>
              <span class="w-meaning">
                {entry.kind === 'variant' && entry.project.variantOf
                  ? `spelling of ${entry.project.variantOf}`
                  : (entry.meaning ?? 'no meaning recorded')}
              </span>
              <LabelBadge label={entry.label} />
            </a>
          </li>
        ))}
      </ul>
      {hits.length > shown ? (
        <button type="button" onClick={() => setShown(shown + PAGE)}>
          Show more ({hits.length - shown} left)
        </button>
      ) : null}
    </section>
  );
}
