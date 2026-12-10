// SPDX-License-Identifier: GPL-3.0-or-later
// Home: the name in runes and Latin letters, and the parts of the app.
import { latinToRunes } from '../../engine';
import { RuneText } from '../../glyphs';
import { useApp } from '../../store';
import type { Route } from '../../types';
import { routeHref } from '../shell/router';

const NAME = "Zu'u Tinvaak Dovah";

export function Home() {
  const { packs, settings, dict } = useApp();
  const parts: { route: Route; title: string; text: string }[] = [
    {
      route: { name: 'learn' },
      title: 'Learn',
      text: packs.gameTexts && settings.showGame ? 'A course: the runes, then real lines from the game, word by word.' : 'A course in the 34 runes.',
    },
    { route: { name: 'dictionary', q: '', label: null }, title: 'Dictionary', text: `${dict.entries.length} words, each with where it comes from.` },
    {
      route: { name: 'translate', from: 'english', q: '' },
      title: 'Translate',
      text: 'Dragon to English word by word; English to Dragon as a draft by rule that never makes up a word.',
    },
    { route: { name: 'runes' }, title: 'Runes', text: 'The 34 runes, a converter, and practice.' },
    {
      route: { name: 'read' },
      title: 'Read',
      text: packs.gameTexts && settings.showGame ? `The ${packs.gameTexts.texts.length} word-wall inscriptions, word by word.` : 'The word-wall inscriptions (switched off or not installed).',
    },
    { route: { name: 'about' }, title: 'About', text: 'Sources, credits and terms.' },
  ];
  return (
    <section class="home">
      <p class="runes-big home-runes">
        <RuneText tokens={latinToRunes(NAME)} label={NAME.toLowerCase()} size="2.4em" />
      </p>
      <h1>{NAME}</h1>
      <p class="tagline">An unofficial guide to the dragon language of The Elder Scrolls V: Skyrim</p>
      <ul class="home-parts">
        {parts.map((p) => (
          <li key={p.title}>
            <a href={routeHref(p.route)}>
              <strong>{p.title}</strong>
              <span>{p.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
