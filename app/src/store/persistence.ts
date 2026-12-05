// SPDX-License-Identifier: GPL-3.0-or-later
// Whether the browser has promised to keep the app's data (ARCHITECTURE.md section 8).
import type { PersistenceStatus } from '../types';

function manager(): StorageManager | null {
  try {
    return typeof navigator !== 'undefined' && navigator.storage ? navigator.storage : null;
  } catch {
    return null;
  }
}

export async function getPersistence(): Promise<PersistenceStatus> {
  const m = manager();
  if (!m || typeof m.persisted !== 'function') return 'unsupported';
  try {
    return (await m.persisted()) ? 'granted' : 'not-granted';
  } catch {
    return 'unsupported';
  }
}

export async function requestPersistence(): Promise<PersistenceStatus> {
  const m = manager();
  if (!m || typeof m.persist !== 'function') return 'unsupported';
  try {
    return (await m.persist()) ? 'granted' : 'not-granted';
  } catch {
    return 'unsupported';
  }
}
