// SPDX-License-Identifier: GPL-3.0-or-later
// The 64 word-wall inscriptions, by shout and the word each teaches.
import { useApp } from '../../store';
import { gameTextsOn } from '../common/bits';
import { routeHref } from '../shell/router';

export function ReadListScreen() {
  const { packs, settings } = useApp();
  if (!gameTextsOn(packs, settings.showGame)) return <NoGameTexts installed={packs.gameTexts !== null} />;
  const texts = [...(packs.gameTexts?.texts ?? [])].sort((a, b) =>
    (a.shout ?? '~').localeCompare(b.shout ?? '~') || (a.teachesIndex ?? 9) - (b.teachesIndex ?? 9) || a.id.localeCompare(b.id),
  );
  return (
    <section>
      <h1>Read</h1>
      <p>
        The {texts.length} word-wall inscriptions of the game, as the game wrote them. Open one to read it in runes, word by word.
      </p>
      <ul class="text-list">
        {texts.map((t) => (
          <li key={t.id}>
            <a href={routeHref({ name: 'text', id: t.id })}>
              <span class="w-display">{t.shout ?? 'A wall in a book'}</span>
              <span class="w-meaning">
                {t.teaches.length ? `teaches ${t.teaches.join(', ')}` : t.location ?? ''}
                {t.game && t.game !== 'Skyrim' ? ` · ${t.game.replace('Skyrim: ', '')}` : ''}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function NoGameTexts({ installed }: { installed: boolean }) {
  return (
    <section>
      <h1>Read</h1>
      {installed ? (
        <p>
          The game's own content is switched off. Switch it on in <a href={routeHref({ name: 'settings' })}>Settings</a> to read the
          inscriptions.
        </p>
      ) : (
        <p>
          The game texts component is not installed in this copy of the app. The dictionary, the runes and everything else work without
          it.
        </p>
      )}
    </section>
  );
}
