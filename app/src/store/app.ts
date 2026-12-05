// SPDX-License-Identifier: GPL-3.0-or-later
// What every screen reads: the packs, the joined dictionary, the settings and the progress.
// App.tsx provides it; screens call useApp().
import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { AppState } from '../types';

export const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const state = useContext(AppContext);
  if (state === null) throw new Error('useApp() was called outside the app.');
  return state;
}
