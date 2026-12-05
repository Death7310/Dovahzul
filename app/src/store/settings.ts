// SPDX-License-Identifier: GPL-3.0-or-later
// The settings (ARCHITECTURE.md section 8).
import type { Settings } from '../types';
import { STORAGE_KEYS } from '../types';
import { readJson, writeJson } from './storage';

export function defaultSettings(): Settings {
  return { schema: 1, showGame: true, showProject: true, noticeSeen: false, lastBackup: null };
}

/** Anything -> valid settings: each field kept if it has the right type, else its default. */
export function normaliseSettings(value: unknown): Settings {
  const d = defaultSettings();
  if (typeof value !== 'object' || value === null) return d;
  const v = value as Record<string, unknown>;
  return {
    schema: 1,
    showGame: typeof v.showGame === 'boolean' ? v.showGame : d.showGame,
    showProject: typeof v.showProject === 'boolean' ? v.showProject : d.showProject,
    noticeSeen: typeof v.noticeSeen === 'boolean' ? v.noticeSeen : d.noticeSeen,
    lastBackup: typeof v.lastBackup === 'string' ? v.lastBackup : d.lastBackup,
  };
}

export function loadSettings(): Settings {
  return normaliseSettings(readJson(STORAGE_KEYS.settings));
}

export function saveSettings(settings: Settings): boolean {
  return writeJson(STORAGE_KEYS.settings, settings);
}
