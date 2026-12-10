// SPDX-License-Identifier: GPL-3.0-or-later
// "Check for updates" on each kind of program (docs/decisions-log.md item 28; ARCHITECTURE.md section 14).
// The Windows and Mac program and the Android program check and install by themselves (desktop/update.cjs,
// android/.../Updater.java); the page only asks them and shows what they answer. Nothing is checked unless the person
// presses the button. The web version updates through its service worker, from its own site.

/** How the program can install a newer version. */
export type UpdateHow =
  /** Windows: the installer runs silently and opens the program again. */
  | 'installer'
  /** Mac: the new app is put in place of this one, which opens again. */
  | 'replace'
  /** Mac, where the app cannot replace itself: the disk image is opened for the person to drag. */
  | 'manual'
  /** Android: Android's installer asks the person to confirm. */
  | 'android'
  /** No file for this system: the release page opens. */
  | 'page'
  /** Web: the new version has been fetched; reloading uses it. */
  | 'reload';

export type UpdateState =
  | { stage: 'idle' }
  | { stage: 'checking' }
  | { stage: 'current'; version: string; latest?: string }
  | { stage: 'available'; version: string; size: number | null; how: UpdateHow; page: string }
  | { stage: 'downloading'; received: number; total: number }
  | { stage: 'installing'; message: string }
  | { stage: 'done'; message: string }
  | { stage: 'error'; message: string; page?: string };

export type UpdaterKind = 'windows' | 'mac' | 'linux' | 'android' | 'web';

export interface Updater {
  kind: UpdaterKind;
  /** Asks for the newest version; resolves to current, available, done or error. */
  check(): Promise<UpdateState>;
  /** Installs what the last check found; resolves to installing, done or error. */
  install(): Promise<UpdateState>;
  /** Every state the program reports by itself (download progress; on Android, everything). Returns a function that stops listening. */
  subscribe(listener: (state: UpdateState) => void): () => void;
}

interface DesktopBridge {
  platform: string;
  checkForUpdate(): Promise<UpdateState>;
  installUpdate(): Promise<UpdateState>;
  onUpdateProgress(listener: (state: UpdateState) => void): () => void;
}

interface AndroidBridge {
  checkUpdate?: () => void;
  installUpdate?: () => void;
}

declare global {
  interface Window {
    /** desktop/preload.cjs */
    ztdDesktop?: DesktopBridge;
    /** MainActivity.Bridge */
    ZtdAndroid?: AndroidBridge;
  }
}

const UNEXPECTED: UpdateState = { stage: 'error', message: 'The program gave no answer. Try again.' };

function desktopUpdater(bridge: DesktopBridge): Updater {
  const kind: UpdaterKind = bridge.platform === 'win32' ? 'windows' : bridge.platform === 'darwin' ? 'mac' : 'linux';
  return {
    kind,
    check: () => bridge.checkForUpdate().catch(() => UNEXPECTED),
    install: () => bridge.installUpdate().catch(() => UNEXPECTED),
    subscribe: (listener) => bridge.onUpdateProgress(listener),
  };
}

function androidUpdater(): Updater {
  const subscribe = (listener: (state: UpdateState) => void) => {
    const handler = (e: Event) => listener((e as CustomEvent<UpdateState>).detail);
    addEventListener('ztd-update', handler);
    return () => removeEventListener('ztd-update', handler);
  };
  /** Starts the work in the Android program and waits for its first answer that ends it. */
  const ask = (start: () => void, ends: readonly UpdateState['stage'][]) =>
    new Promise<UpdateState>((resolve) => {
      const stop = subscribe((s) => {
        if (ends.includes(s.stage)) {
          stop();
          resolve(s);
        }
      });
      // Called on the bridge object itself: Android's bridge methods cannot be detached from it.
      start();
    });
  return {
    kind: 'android',
    check: () => ask(() => window.ZtdAndroid!.checkUpdate!(), ['current', 'available', 'done', 'error']),
    install: () => ask(() => window.ZtdAndroid!.installUpdate!(), ['installing', 'done', 'error']),
    subscribe,
  };
}

function webUpdater(): Updater {
  return {
    kind: 'web',
    async check() {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg) return { stage: 'error', message: 'This copy of the app does not update itself. Reload the page while connected to get the newest version.' };
        await reg.update();
        if (reg.installing || reg.waiting) return { stage: 'available', version: '', size: null, how: 'reload', page: '' };
        return { stage: 'current', version: __APP_VERSION__ };
      } catch {
        return { stage: 'error', message: "Could not reach the app's site. Check the connection and try again." };
      }
    },
    async install() {
      location.reload();
      return { stage: 'installing', message: 'Reloading…' };
    },
    subscribe: () => () => undefined,
  };
}

/** The updater for this program, or null where there is none (a page drawn on a server, a browser with no service workers). */
export function getUpdater(): Updater | null {
  if (typeof window === 'undefined') return null;
  const desktop = window.ztdDesktop;
  if (desktop && typeof desktop.checkForUpdate === 'function') return desktopUpdater(desktop);
  const android = window.ZtdAndroid;
  if (android && typeof android.checkUpdate === 'function' && typeof android.installUpdate === 'function') return androidUpdater();
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) return webUpdater();
  return null;
}

/** "121.4 MB". */
export function megabytes(bytes: number): string {
  return `${(bytes / 1e6).toFixed(bytes < 1e7 ? 1 : 0)} MB`;
}
