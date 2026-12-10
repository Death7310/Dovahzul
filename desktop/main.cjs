// SPDX-License-Identifier: GPL-3.0-or-later
// The Windows and Mac program: the app's own files, served from inside the program at app://zuu-tinvaak-dovah/,
// shown in one window. Nothing is fetched from the network; a link to another site opens in the system browser.
'use strict';
const { app, BrowserWindow, nativeTheme, net, protocol, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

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
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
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
