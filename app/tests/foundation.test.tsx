// SPDX-License-Identifier: GPL-3.0-or-later
// Checks of the contracts themselves: constants, routes, the store's pure functions, and that every route has a screen.
import { render } from 'preact-render-to-string';
import { describe, expect, it } from 'vitest';
import { Screen } from '../src/App';
import {
  backupFileName,
  defaultSettings,
  emptyCourse,
  emptyProgress,
  loadProgress,
  loadSettings,
  makeBackup,
  parseBackup,
  recordAnswer,
} from '../src/store';
import { readFileSync } from 'node:fs';
import { buildDictionary } from '../src/engine';
import { AppContext } from '../src/store';
import type { AppState, LoadedPacks, Route } from '../src/types';
import { APP_ID, DOUBLE_RUNES, LABEL_NAMES, LABELS, RUNE_IDS } from '../src/types';
import { parseRoute, routeHref } from '../src/ui/shell/router';

const pack = (f: string) => JSON.parse(readFileSync(new URL(`../public/packs/${f}`, import.meta.url), 'utf8'));
const packs: LoadedPacks = {
  manifest: pack('manifest.json'),
  project: pack('project.json'),
  thuum: pack('thuum.json'),
  wiki: pack('wiki.json'),
  gameTexts: pack('game-texts.json'),
};

describe('shared constants', () => {
  it('has 34 runes, nine of them two-letter runes, and no rune for c', () => {
    expect(RUNE_IDS).toHaveLength(34);
    expect(new Set(RUNE_IDS).size).toBe(34);
    expect(DOUBLE_RUNES).toHaveLength(9);
    expect(RUNE_IDS.filter((r) => r.length === 2).sort()).toEqual([...DOUBLE_RUNES].sort());
    expect(RUNE_IDS).not.toContain('C');
  });
  it('names every label', () => {
    expect(LABELS).toHaveLength(10);
    for (const label of LABELS) expect(LABEL_NAMES[label]).not.toBe('');
  });
});

describe('routes', () => {
  const routes: Route[] = [
    { name: 'home' },
    { name: 'learn' },
    { name: 'lesson', id: '1' },
    { name: 'lesson', id: '8' },
    { name: 'review' },
    { name: 'dictionary', q: '', label: null },
    { name: 'dictionary', q: 'storm voice', label: 'guide_website' },
    { name: 'word', key: "thu'um" },
    { name: 'word', key: 'grah-zeymahzin' },
    { name: 'runes' },
    { name: 'convert' },
    { name: 'practice' },
    { name: 'read' },
    { name: 'text', id: 'ww-animal-allegiance-1' },
    { name: 'settings' },
    { name: 'about' },
    { name: 'translate', from: 'english', q: '' },
    { name: 'translate', from: 'english', q: "I am the Dragonborn. The computer's wing?" },
    { name: 'translate', from: 'dragon', q: 'Fus Ro Dah\nxyzzy & fus' },
  ];
  it('every route survives a trip through its address', () => {
    for (const route of routes) expect(parseRoute(routeHref(route))).toEqual(route);
  });
  it('reads the empty address as home and an unknown one as not found', () => {
    expect(parseRoute('')).toEqual({ name: 'home' });
    expect(parseRoute('#')).toEqual({ name: 'home' });
    expect(parseRoute('#/nowhere').name).toBe('not-found');
    expect(parseRoute('#/dictionary?label=nonsense')).toEqual({ name: 'dictionary', q: '', label: null });
    expect(parseRoute('#/translate?from=klingon&q=hi')).toEqual({ name: 'translate', from: 'english', q: 'hi' });
  });
  it('every route has a screen that renders, with the real packs', () => {
    const state: AppState = {
      packs,
      dict: buildDictionary(packs, { showGame: true, showProject: true }),
      settings: defaultSettings(),
      setSettings: () => undefined,
      progress: emptyProgress(),
      setProgress: () => undefined,
      course: emptyCourse(),
      setCourse: () => undefined,
    };
    for (const route of [...routes, { name: 'word', key: 'dovah' } as Route, { name: 'text', id: 'ww-animal-allegiance-1' } as Route, { name: 'not-found', hash: '#/x' } as Route]) {
      const html = render(
        <AppContext.Provider value={state}>
          <Screen route={route} />
        </AppContext.Provider>,
      );
      expect(html, route.name).toMatch(/<h1[ >]/);
    }
  });
});

describe('store', () => {
  it('starts with both kinds of content on and the notice not yet seen', () => {
    expect(defaultSettings()).toEqual({ schema: 1, showGame: true, showProject: true, noticeSeen: false, lastBackup: null });
  });
  it('gives defaults where the device has no storage', () => {
    expect(loadSettings()).toEqual(defaultSettings());
    expect(loadProgress()).toEqual(emptyProgress());
  });
  it('moves a rune up a box when right and back to box 0 when wrong', () => {
    const now = new Date('2026-11-24T12:00:00Z');
    let p = emptyProgress();
    p = recordAnswer(p, 'AA', true, now);
    p = recordAnswer(p, 'AA', true, now);
    expect(p.runes.AA).toEqual({ seen: 2, correct: 2, streak: 2, box: 2, last: now.toISOString() });
    p = recordAnswer(p, 'AA', false, now);
    expect(p.runes.AA).toMatchObject({ seen: 3, correct: 2, streak: 0, box: 0 });
    for (let i = 0; i < 9; i += 1) p = recordAnswer(p, 'AA', true, now);
    expect(p.runes.AA?.box).toBe(5);
    expect(emptyProgress().runes).toEqual({});
  });
  it('writes a backup and reads it back', () => {
    const now = new Date('2026-11-24T12:00:00Z');
    const settings = { ...defaultSettings(), showProject: false, noticeSeen: true };
    const progress = recordAnswer(emptyProgress(), 'UU', true, now);
    const backup = makeBackup(settings, progress, now);
    expect(backup.app).toBe(APP_ID);
    expect(backupFileName(now)).toBe('zuu-tinvaak-dovah-backup-2026-11-24.json');
    expect(parseBackup(JSON.stringify(backup))).toEqual(backup);
  });
  it('refuses files that are not backups, in plain words', () => {
    expect(() => parseBackup('not json')).toThrow(/not a backup file/);
    expect(() => parseBackup('{"app":"other","kind":"backup","schema":1}')).toThrow(/not a backup file/);
    expect(() => parseBackup(JSON.stringify({ app: APP_ID, kind: 'backup', schema: 2 }))).toThrow(/newer version/);
  });
  it('repairs a damaged backup instead of failing', () => {
    const text = JSON.stringify({ app: APP_ID, kind: 'backup', schema: 1, settings: { showGame: 'yes' }, progress: { runes: { QQ: {}, A: { seen: 3, correct: 9, box: 99, last: 'x' } } } });
    const backup = parseBackup(text);
    expect(backup.settings).toEqual(defaultSettings());
    expect(backup.progress.runes).toEqual({ A: { seen: 3, correct: 3, streak: 0, box: 5, last: 'x' } });
  });
});
