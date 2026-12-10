// SPDX-License-Identifier: GPL-3.0-or-later
// "Check for updates" on the page's side: which program it is in, and how it asks the Windows, Mac and Android programs.
// The programs' own checking and installing are tested in desktop/test/ and on the build machines.
import { afterEach, describe, expect, it } from 'vitest';
import type { UpdateState } from '../src/platform/update';
import { getUpdater, megabytes } from '../src/platform/update';

const g = globalThis as unknown as Record<string, unknown>;
afterEach(() => {
  for (const k of ['window', 'addEventListener', 'removeEventListener', 'dispatchEvent', 'ztdDesktop', 'ZtdAndroid']) delete g[k];
});

/** A stand-in window that can hold events, as the WebView's page does. */
function fakeWindow() {
  const t = new EventTarget();
  g.window = globalThis;
  g.addEventListener = t.addEventListener.bind(t);
  g.removeEventListener = t.removeEventListener.bind(t);
  g.dispatchEvent = t.dispatchEvent.bind(t);
  return (detail: UpdateState) => t.dispatchEvent(new CustomEvent('ztd-update', { detail }));
}

describe('which updater', () => {
  it('has none where the page is drawn without a window', () => {
    expect(getUpdater()).toBeNull();
  });

  it('asks the Windows or Mac program through its bridge, and passes on its progress', async () => {
    fakeWindow();
    const progress: ((s: UpdateState) => void)[] = [];
    g.ztdDesktop = {
      platform: 'win32',
      checkForUpdate: async () => ({ stage: 'available', version: '0.3.0', size: 121e6, how: 'installer', page: 'https://github.com/x' }),
      installUpdate: async () => {
        progress.forEach((p) => p({ stage: 'downloading', received: 5, total: 10 }));
        return { stage: 'installing', message: 'closing' };
      },
      onUpdateProgress: (cb: (s: UpdateState) => void) => {
        progress.push(cb);
        return () => progress.splice(progress.indexOf(cb), 1);
      },
    };
    const u = getUpdater()!;
    expect(u.kind).toBe('windows');
    expect(await u.check()).toMatchObject({ stage: 'available', how: 'installer' });
    const seen: UpdateState[] = [];
    const stop = u.subscribe((s) => seen.push(s));
    expect(await u.install()).toEqual({ stage: 'installing', message: 'closing' });
    expect(seen).toEqual([{ stage: 'downloading', received: 5, total: 10 }]);
    stop();
    expect(progress).toHaveLength(0);
  });

  it('turns a failed call to the program into a plain error', async () => {
    fakeWindow();
    g.ztdDesktop = { platform: 'darwin', checkForUpdate: () => Promise.reject(new Error('x')), installUpdate: () => Promise.reject(new Error('x')), onUpdateProgress: () => () => undefined };
    const u = getUpdater()!;
    expect(u.kind).toBe('mac');
    expect((await u.check()).stage).toBe('error');
  });

  it("asks the Android program, and waits for the answer it sends back as an event", async () => {
    const send = fakeWindow();
    const calls: string[] = [];
    g.ZtdAndroid = {
      checkUpdate() {
        calls.push('check');
        setTimeout(() => {
          send({ stage: 'checking' });
          send({ stage: 'current', version: '0.3.0', latest: '0.3.0' });
        }, 5);
      },
      installUpdate() {
        calls.push('install');
        setTimeout(() => {
          send({ stage: 'downloading', received: 1, total: 2 });
          send({ stage: 'installing', message: 'Android will ask you to confirm.' });
        }, 5);
      },
    };
    const u = getUpdater()!;
    expect(u.kind).toBe('android');
    expect(await u.check()).toEqual({ stage: 'current', version: '0.3.0', latest: '0.3.0' });
    const seen: string[] = [];
    const stop = u.subscribe((s) => seen.push(s.stage));
    expect((await u.install()).stage).toBe('installing');
    stop();
    expect(seen).toEqual(['downloading', 'installing']);
    expect(calls).toEqual(['check', 'install']);
  });

  it('does not take an Android program without the update bridge (an older version) for one with it', () => {
    fakeWindow();
    g.ZtdAndroid = { saveText() {} };
    expect(getUpdater()?.kind ?? null).not.toBe('android');
  });
});

it('writes sizes in megabytes', () => {
  expect(megabytes(186035)).toBe('0.2 MB');
  expect(megabytes(121350666)).toBe('121 MB');
});
