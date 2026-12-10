// SPDX-License-Identifier: GPL-3.0-or-later
// Hash routing (ARCHITECTURE.md section 7).
import { useEffect, useState } from 'preact/hooks';
import type { Label, Route } from '../../types';
import { LABELS } from '../../types';

function decode(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

/** "#/word/thu'um" -> { name: 'word', key: "thu'um" }. Never throws; an unknown address gives 'not-found'. */
export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#/, '');
  const [pathPart = '', queryPart = ''] = raw.split('?');
  const segments = pathPart.split('/').filter((s) => s !== '').map(decode);
  const [a, b, ...rest] = segments;
  if (rest.length > 0) return { name: 'not-found', hash };
  if (a === undefined) return { name: 'home' };
  if (a === 'dictionary' && b === undefined) {
    const params = new URLSearchParams(queryPart);
    const label = params.get('label');
    return {
      name: 'dictionary',
      q: params.get('q') ?? '',
      label: label !== null && (LABELS as readonly string[]).includes(label) ? (label as Label) : null,
    };
  }
  if (a === 'word' && b !== undefined) return { name: 'word', key: b };
  if (a === 'runes' && b === undefined) return { name: 'runes' };
  if (a === 'runes' && b === 'convert') return { name: 'convert' };
  if (a === 'runes' && b === 'practice') return { name: 'practice' };
  if (a === 'read' && b === undefined) return { name: 'read' };
  if (a === 'read' && b !== undefined) return { name: 'text', id: b };
  if (a === 'settings' && b === undefined) return { name: 'settings' };
  if (a === 'about' && b === undefined) return { name: 'about' };
  if (a === 'translate' && b === undefined) {
    const params = new URLSearchParams(queryPart);
    return { name: 'translate', from: params.get('from') === 'dragon' ? 'dragon' : 'english', q: params.get('q') ?? '' };
  }
  if (a === 'learn' && b === undefined) return { name: 'learn' };
  if (a === 'learn' && b === 'review') return { name: 'review' };
  if (a === 'learn' && b !== undefined && /^\d{1,4}$/.test(b)) return { name: 'lesson', id: String(Number(b)) };
  return { name: 'not-found', hash };
}

/** The address of a route, for href attributes: "#/read/ww-animal-allegiance-1". */
export function routeHref(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'dictionary': {
      const params = new URLSearchParams();
      if (route.q !== '') params.set('q', route.q);
      if (route.label !== null) params.set('label', route.label);
      const query = params.toString();
      return query === '' ? '#/dictionary' : `#/dictionary?${query}`;
    }
    case 'word':
      return `#/word/${encodeURIComponent(route.key)}`;
    case 'runes':
      return '#/runes';
    case 'convert':
      return '#/runes/convert';
    case 'practice':
      return '#/runes/practice';
    case 'read':
      return '#/read';
    case 'text':
      return `#/read/${encodeURIComponent(route.id)}`;
    case 'settings':
      return '#/settings';
    case 'about':
      return '#/about';
    case 'learn':
      return '#/learn';
    case 'review':
      return '#/learn/review';
    case 'lesson':
      return `#/learn/${encodeURIComponent(route.id)}`;
    case 'translate': {
      const params = new URLSearchParams();
      if (route.from === 'dragon') params.set('from', 'dragon');
      if (route.q !== '') params.set('q', route.q);
      const query = params.toString();
      return query === '' ? '#/translate' : `#/translate?${query}`;
    }
    case 'not-found':
      return route.hash.startsWith('#') ? route.hash : `#${route.hash}`;
  }
}

/** Go to a route. `replace` changes the address without adding a step to the browser's history (for typing in a search box). */
export function navigate(route: Route, replace = false): void {
  const href = routeHref(route);
  if (replace) {
    history.replaceState(null, '', href);
    dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = href;
  }
}

/** The current route; the component is drawn again when the address changes. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(location.hash));
  useEffect(() => {
    const onChange = (): void => setRoute(parseRoute(location.hash));
    addEventListener('hashchange', onChange);
    return () => removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
