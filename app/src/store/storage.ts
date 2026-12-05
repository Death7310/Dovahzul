// SPDX-License-Identifier: GPL-3.0-or-later
// Reading and writing the device's storage, without ever throwing.

function box(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** The stored value parsed as JSON, or null where nothing readable is stored. */
export function readJson(key: string): unknown {
  try {
    const raw = box()?.getItem(key);
    return raw === null || raw === undefined ? null : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

/** Store a value as JSON. False if the browser refused. */
export function writeJson(key: string, value: unknown): boolean {
  try {
    const store = box();
    if (!store) return false;
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
