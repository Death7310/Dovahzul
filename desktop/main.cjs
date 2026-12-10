// SPDX-License-Identifier: GPL-3.0-or-later
// The Windows and Mac program: the app's own files, served from inside the program at app://zuu-tinvaak-dovah/,
// shown in one window. The page fetches nothing from the network; a link to another site opens in the system browser.
// The one use of the network is "Check for updates" in Settings, and only when the person presses it (update.cjs).
'use strict';
const { app, BrowserWindow, ipcMain, nativeTheme, net, protocol, session, shell } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const updater = require('./update.cjs');

const HOST = 'zuu-tinvaak-dovah';
const ORIGIN = `app://${HOST}`;
const WEB = path.join(__dirname, 'web');

// A standard, secure scheme: the page gets its own origin, so fetch, storage and the content security policy work as on the web.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

if (!app.requestSingleInstanceLock()) app.quit();

let win = null;

/** Serves a file of the web app, and nothing outside it. */
async function serve(request) {
  const url = new URL(request.url);
  let rel;
  try {
    rel = decodeURIComponent(url.pathname);
  } catch {
    return new Response('Not found', { status: 404 });
  }
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.resolve(WEB, `.${rel}`);
  if (url.host !== HOST || !file.startsWith(WEB + path.sep)) return new Response('Not found', { status: 404 });
  try {
    return await net.fetch(pathToFileURL(file).toString());
  } catch {
    return new Response('Not found', { status: 404 });
  }
}

/** Opens a web address in the system browser; only https addresses. */
function openOutside(address) {
  try {
    const u = new URL(address);
    if (u.protocol === 'https:') void shell.openExternal(u.toString());
  } catch {
    // Not an address: ignore.
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1100,
    height: 820,
    minWidth: 360,
    minHeight: 480,
    title: "Zu'u Tinvaak Dovah",
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#16181d' : '#f6f4ef',
    show: false,
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, preload: path.join(__dirname, 'preload.cjs') },
  });
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => {
    win = null;
  });
  void win.loadURL(`${ORIGIN}/index.html`);
  return win;
}

app.on('web-contents-created', (_event, contents) => {
  contents.on('will-navigate', (event, address) => {
    if (!address.startsWith(`${ORIGIN}/`)) {
      event.preventDefault();
      openOutside(address);
    }
  });
  contents.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: 'deny' };
  });
  contents.on('will-attach-webview', (event) => event.preventDefault());
});

/* ---------- Updating, only when the person asks (docs/decisions-log.md item 28) ---------- */

/** The release found by the last check. The page can ask to install it, but never names a file or an address. */
let offered = null;
let updating = false;
const netFetch = (url, init) => net.fetch(url, init);

/** How this program can install the release: by the Windows installer, by replacing the Mac app, by opening the disk image, or only by opening the release page. */
function howToInstall(release) {
  if (!release.asset) return 'page';
  if (process.platform === 'win32') return 'installer';
  if (process.platform === 'darwin') return updater.macCanReplace(updater.macBundle(app.getPath('exe'))) ? 'replace' : 'manual';
  return 'page';
}

const fromOwnPage = (event) => typeof event.senderFrame?.url === 'string' && event.senderFrame.url.startsWith(`${ORIGIN}/`);
const failed = (e, fallback) => ({ stage: 'error', message: e instanceof updater.UpdateError ? e.message : fallback });

ipcMain.handle('update:check', async (event) => {
  if (!fromOwnPage(event)) return { stage: 'error', message: 'Refused.' };
  try {
    const r = await updater.check({ fetch: netFetch, current: app.getVersion(), platform: process.platform });
    offered = r.newer ? r : null;
    if (!r.newer) return { stage: 'current', version: app.getVersion(), latest: r.version };
    return { stage: 'available', version: r.version, size: r.asset ? r.asset.size : null, how: howToInstall(r), page: r.page };
  } catch (e) {
    return failed(e, 'The check failed. Try again later.');
  }
});

ipcMain.handle('update:install', async (event) => {
  if (!fromOwnPage(event)) return { stage: 'error', message: 'Refused.' };
  const r = offered;
  if (!r) return { stage: 'error', message: 'Check for updates first.' };
  const how = howToInstall(r);
  if (how === 'page') {
    openOutside(r.page);
    return { stage: 'done', message: 'The release page is open in your browser.' };
  }
  if (updating) return { stage: 'error', message: 'The update is already downloading.' };
  updating = true;
  try {
    const dir = how === 'manual' ? app.getPath('downloads') : fs.mkdtempSync(path.join(app.getPath('temp'), 'ztd-update-'));
    const dest = path.join(dir, r.asset.name);
    await updater.download({
      fetch: netFetch,
      asset: r.asset,
      dest,
      onProgress: (received, total) => {
        if (!event.sender.isDestroyed()) event.sender.send('update:progress', { stage: 'downloading', received, total });
      },
    });
    const closing = `Installing version ${r.version}. The program closes now and opens again when it is done.`;
    if (how === 'installer') {
      spawn(dest, updater.WINDOWS_INSTALLER_ARGS, { detached: true, stdio: 'ignore' }).unref();
      setTimeout(() => app.quit(), 800);
      return { stage: 'installing', message: closing };
    }
    if (how === 'replace') {
      const script = path.join(dir, 'update.sh');
      fs.writeFileSync(script, updater.MAC_SCRIPT, { mode: 0o755 });
      const log = fs.openSync(path.join(dir, 'update.log'), 'a');
      spawn('/bin/sh', [script, String(process.pid), dest, updater.macBundle(app.getPath('exe')), '1'], { detached: true, stdio: ['ignore', log, log] }).unref();
      setTimeout(() => app.quit(), 800);
      return { stage: 'installing', message: closing };
    }
    const problem = await shell.openPath(dest);
    return {
      stage: 'done',
      message: problem
        ? `Version ${r.version} is saved in your Downloads folder as ${r.asset.name}. Open it, quit this program, and drag Zu'u Tinvaak Dovah onto Applications, choosing Replace.`
        : `Version ${r.version} is open from your Downloads folder. Quit this program, then drag Zu'u Tinvaak Dovah onto Applications and choose Replace.`,
    };
  } catch (e) {
    return failed(e, 'The update failed. Try again later.');
  } finally {
    updating = false;
  }
});

app.on('second-instance', () => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});

app.whenReady().then(() => {
  protocol.handle('app', serve);
  // The app asks for nothing: no camera, microphone, location or notifications.
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, answer) => answer(false));
  if (process.platform === 'darwin') {
    app.setAboutPanelOptions({
      applicationName: "Zu'u Tinvaak Dovah",
      applicationVersion: app.getVersion(),
      credits: 'Unofficial fan project. Not made or endorsed by Bethesda or ZeniMax. See About in the app for sources and licences.',
    });
  }
  createWindow();
  if (process.env.ZTD_SELFTEST) void selfTest(win, process.env.ZTD_SELFTEST);
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

/**
 * Self-test for the build machines, run only when ZTD_SELFTEST names a folder: opens the main screens, checks them,
 * saves pictures and a report there, and quits with 0 if every check passed.
 */
async function selfTest(w, outDir) {
  const contents = w.webContents;
  const checks = [];
  const outside = [];
  const ownFiles = pathToFileURL(WEB).toString() + '/';
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    // The program reading its own packed files (serve() above) is not a request to another site.
    if (!/^(app|data|blob|devtools|chrome-extension):/.test(details.url) && !details.url.startsWith(ownFiles)) outside.push(details.url);
    callback({});
  });
  const js = (code) => contents.executeJavaScript(code, true);
  const until = async (what, expr, ms = 20000) => {
    const start = Date.now();
    for (;;) {
      let got = null;
      try {
        got = await js(expr);
      } catch {
        got = null;
      }
      if (got) {
        checks.push({ what, ok: true, got });
        return;
      }
      if (Date.now() - start > ms) {
        checks.push({ what, ok: false });
        return;
      }
      await new Promise((r) => setTimeout(r, 200));
    }
  };
  const go = (hash) => js(`location.hash = ${JSON.stringify(hash)}`);
  const notes = [];
  const picture = async (name) => {
    // A picture is for people to look at; a machine with no screen may not be able to take one, and that is no failure.
    await new Promise((r) => setTimeout(r, 400));
    try {
      const image = await contents.capturePage();
      fs.writeFileSync(path.join(outDir, `${name}.jpg`), image.toJPEG(70));
    } catch (e) {
      notes.push(`no picture of ${name}: ${e}`);
    }
  };
  try {
    fs.mkdirSync(outDir, { recursive: true });
    if (contents.isLoading()) await new Promise((r) => contents.once('did-finish-load', r));
    await until('the home screen shows', `document.querySelector('main h1') && document.querySelector('main h1').textContent`);
    await picture('home');
    await go('#/dictionary?q=dovah');
    await until('search "dovah" finds Dovah first', `(document.querySelector('.word-list a .w-display') || {}).textContent === 'Dovah' && 'Dovah'`);
    await go('#/runes');
    await until('the chart draws 34 runes and no stand-in', `document.querySelectorAll('.rune-chart li').length === 34 && !document.querySelector('svg[data-standin]') && '34'`);
    await picture('runes');
    await go('#/read/ww-dismay-1');
    await until('an inscription shows its words in runes', `document.querySelectorAll('.ins-word svg.rune').length > 5 && String(document.querySelectorAll('.ins-word').length)`);
    await picture('read');
    await go('#/learn/8');
    await until('a course lesson shows its line word by word', `document.querySelectorAll('.cl-line .cl-word svg.rune').length > 2 && String(document.querySelectorAll('.cl-line .cl-word').length)`);
    await picture('learn');
    await go('#/translate?q=I%20am%20the%20Dragonborn.');
    await until('the translator drafts a sentence in runes', `(document.querySelector('.tr-latin') || {}).textContent === "Zu'u los Dovahkiin." && document.querySelectorAll('.tr-draft svg.rune').length > 9 && 'drafted'`);
    await picture('translate');
    await go('#/word/pahklok');
    await until('a word page opens', `(document.querySelector('main h1') || {}).textContent === 'Pahklok' && 'Pahklok'`);
    // "Check for updates" asks GitHub, and only GitHub. GitHub may limit requests from shared build machines; that answer counts too.
    const before = outside.length;
    await go('#/settings');
    await until('Settings offers Check for updates', `[...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Check for updates') && 'yes'`);
    await js(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Check for updates').click(); true`);
    await until(
      'pressing it gets an answer from GitHub',
      `(() => { const s = document.querySelector('.update-status'); const t = s ? s.textContent : ''; return /newest version|is available|limiting requests/.test(t) && t; })()`,
      30000,
    );
    const asked = outside.splice(before);
    checks.push({ what: 'the check asked api.github.com and nothing else', ok: asked.every((u) => u.startsWith('https://api.github.com/')), got: asked });
    await until('settings are kept on the device', `(localStorage.setItem('ztd.selftest', '1'), localStorage.getItem('ztd.selftest') === '1' && (localStorage.removeItem('ztd.selftest'), 'yes'))`);
  } catch (e) {
    checks.push({ what: 'the self-test ran to the end', ok: false, got: String(e) });
  }
  checks.push({ what: 'no request to any other site', ok: outside.length === 0, got: outside.slice(0, 5) });
  const ok = checks.every((c) => c.ok);
  const report = { ok, version: app.getVersion(), electron: process.versions.electron, chrome: process.versions.chrome, platform: process.platform, arch: process.arch, checks, notes };
  fs.writeFileSync(path.join(outDir, 'selftest.json'), JSON.stringify(report, null, 1));
  app.exit(ok ? 0 : 1);
}
