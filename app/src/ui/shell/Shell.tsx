// SPDX-License-Identifier: GPL-3.0-or-later
// The frame around every screen: title and main navigation.
import type { ComponentChildren } from 'preact';
import type { Route } from '../../types';
import { routeHref } from './router';

const NAV: { label: string; route: Route; section: string }[] = [
  { label: 'Home', route: { name: 'home' }, section: 'home' },
  { label: 'Learn', route: { name: 'learn' }, section: 'learn' },
  { label: 'Dictionary', route: { name: 'dictionary', q: '', label: null }, section: 'dictionary' },
  { label: 'Translate', route: { name: 'translate', from: 'english', q: '' }, section: 'translate' },
  { label: 'Runes', route: { name: 'runes' }, section: 'runes' },
  { label: 'Read', route: { name: 'read' }, section: 'read' },
  { label: 'Settings', route: { name: 'settings' }, section: 'settings' },
  { label: 'About', route: { name: 'about' }, section: 'about' },
];

/** The navigation entry a route belongs to. */
export function sectionOf(route: Route): string {
  switch (route.name) {
    case 'word':
      return 'dictionary';
    case 'convert':
    case 'practice':
      return 'runes';
    case 'text':
      return 'read';
    case 'lesson':
    case 'review':
      return 'learn';
    case 'not-found':
      return '';
    default:
      return route.name;
  }
}

/** The unofficial-project notice (NOTICE.md), shown on first run and in About. */
export const NOTICE_TEXT =
  'Unofficial fan project. Not affiliated with, endorsed or sponsored by Bethesda Softworks, ZeniMax Media or Microsoft. ' +
  'The Elder Scrolls and Skyrim are trademarks of ZeniMax Media Inc. Dragon-language text from the games belongs to its owners. ' +
  'It is quoted here for study and commentary, and no licence in it is claimed or granted.';

export function Shell({ route, children }: { route: Route; children: ComponentChildren }) {
  const here = sectionOf(route);
  return (
    <div class="shell">
      <header class="shell-header">
        <a class="shell-title" href={routeHref({ name: 'home' })}>
          Zu'u Tinvaak Dovah
        </a>
        <nav aria-label="Main">
          <ul class="shell-nav">
            {NAV.map((item) => (
              <li key={item.section}>
                <a href={routeHref(item.route)} aria-current={item.section === here ? 'page' : undefined}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main class="shell-main">{children}</main>
    </div>
  );
}
