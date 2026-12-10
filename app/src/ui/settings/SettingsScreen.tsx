// SPDX-License-Identifier: GPL-3.0-or-later
// Settings: the two content switches (both on by default), backup and restore, whether the browser keeps the data, and updates.
import { useEffect, useState } from 'preact/hooks';
import {
  backupFileName,
  getPersistence,
  makeBackup,
  parseBackup,
  requestPersistence,
  restoreBackup,
  useApp,
} from '../../store';
import type { PersistenceStatus } from '../../types';
import { UpdateSection } from './UpdateSection';

const PERSIST_TEXT: Record<PersistenceStatus, string> = {
  granted: 'The browser has promised to keep this app\'s data.',
  'not-granted': 'The browser may clear this app\'s data if the device runs short of space. Keep a backup.',
  unsupported: 'This browser cannot say whether it will keep the data. Keep a backup.',
};

export function SettingsScreen() {
  const { settings, setSettings, progress, setProgress, course, setCourse, packs } = useApp();
  const [persist, setPersist] = useState<PersistenceStatus | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    getPersistence().then(setPersist, () => setPersist('unsupported'));
  }, []);

  const backup = () => {
    const now = new Date();
    const file = makeBackup(settings, progress, now, course);
    const blob = new Blob([`${JSON.stringify(file, null, 1)}\n`], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName(now);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSettings({ lastBackup: now.toISOString() });
    setMessage(`Backup saved as ${a.download}.`);
  };

  const restore = async (input: HTMLInputElement) => {
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    try {
      const b = parseBackup(await f.text());
      if (!restoreBackup(b)) throw new Error('The browser refused to store the restored data.');
      setSettings({ ...b.settings });
      setProgress(b.progress);
      if (b.course) setCourse(b.course);
      setMessage(`Restored the backup made ${b.created ? b.created.slice(0, 10) : 'on an unknown date'}.`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'The file could not be restored.');
    }
  };

  return (
    <section>
      <h1>Settings</h1>
      <h2>What to show</h2>
      <label class="switch">
        <input type="checkbox" checked={settings.showGame} onChange={(ev) => setSettings({ showGame: (ev.currentTarget as HTMLInputElement).checked })} />
        <span>
          <strong>The game's own content</strong>
          <span class="muted"> The words of the game and its guides, and the word-wall inscriptions.</span>
        </span>
      </label>
      <label class="switch">
        <input type="checkbox" checked={settings.showProject} onChange={(ev) => setSettings({ showProject: (ev.currentTarget as HTMLInputElement).checked })} />
        <span>
          <strong>This project's additions</strong>
          <span class="muted"> Words coined for this project under its published rules.</span>
        </span>
      </label>
      {!packs.gameTexts ? <p class="muted">The game texts component is not installed in this copy of the app.</p> : null}

      <h2>Backup</h2>
      <p>Your settings, rune practice and course progress are kept only on this device. A backup file lets you move them or keep them safe.</p>
      <p>
        <button type="button" onClick={backup}>
          Save a backup file
        </button>
      </p>
      <label class="field">
        <span>Restore from a backup file</span>
        <input type="file" accept="application/json,.json" onChange={(ev) => void restore(ev.currentTarget as HTMLInputElement)} />
      </label>
      {settings.lastBackup ? <p class="muted">Last backup: {settings.lastBackup.slice(0, 10)}.</p> : null}
      {message ? (
        <p role="status" class="note">
          {message}
        </p>
      ) : null}

      <h2>Keeping the data</h2>
      <p>{persist ? PERSIST_TEXT[persist] : 'Checking…'}</p>
      {persist === 'not-granted' ? (
        <p>
          <button type="button" onClick={() => void requestPersistence().then(setPersist)}>
            Ask the browser to keep the data
          </button>
        </p>
      ) : null}

      <h2>Version and updates</h2>
      <p class="muted">
        App {__APP_VERSION__} · data {packs.manifest.version} · {packs.manifest.counts.entries} entries
        {packs.manifest.counts.gameTexts ? ` · ${packs.manifest.counts.gameTexts} inscriptions` : ''}
      </p>
      <UpdateSection />
    </section>
  );
}
