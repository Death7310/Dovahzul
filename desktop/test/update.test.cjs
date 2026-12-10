// SPDX-License-Identifier: GPL-3.0-or-later
// The updater's parts that need no Electron: reading GitHub's answer, downloading with a checksum, and the Mac swap
// script (run here with stand-ins for macOS's hdiutil, ditto and open; the Mac build machine runs it for real).
// Run: npm test (in desktop/).
'use strict';
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const u = require('../update.cjs');

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const DL = `https://github.com/${u.REPO}/releases/download/v0.3.0/`;
const release = (over = {}) => ({
  tag_name: 'v0.3.0',
  html_url: `https://github.com/${u.REPO}/releases/tag/v0.3.0`,
  assets: [
    { name: 'Zuu-Tinvaak-Dovah-0.3.0-windows-setup.exe', size: 10, digest: `sha256:${'a'.repeat(64)}`, browser_download_url: `${DL}Zuu-Tinvaak-Dovah-0.3.0-windows-setup.exe` },
    { name: 'Zuu-Tinvaak-Dovah-0.3.0-mac.dmg', size: 20, digest: `sha256:${'b'.repeat(64)}`, browser_download_url: `${DL}Zuu-Tinvaak-Dovah-0.3.0-mac.dmg` },
    { name: 'Zuu-Tinvaak-Dovah-0.3.0-android.apk', size: 5, digest: `sha256:${'c'.repeat(64)}`, browser_download_url: `${DL}Zuu-Tinvaak-Dovah-0.3.0-android.apk` },
  ],
  ...over,
});
const answer = (status, body, headers = {}) => async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers });

test('compares versions by number, not as text', () => {
  assert.equal(u.compareVersions('0.10.0', '0.9.9'), 1);
  assert.equal(u.compareVersions('v0.3.0', '0.3.0'), 0);
  assert.equal(u.compareVersions('0.2.0', '0.3.0'), -1);
  assert.throws(() => u.compareVersions('0.3', '0.3.0'), u.UpdateError);
});

test("picks this system's file, with its size and checksum", () => {
  assert.deepEqual(u.readRelease(release(), 'win32').asset, {
    name: 'Zuu-Tinvaak-Dovah-0.3.0-windows-setup.exe',
    size: 10,
    url: `${DL}Zuu-Tinvaak-Dovah-0.3.0-windows-setup.exe`,
    sha256: 'a'.repeat(64),
  });
  assert.equal(u.readRelease(release(), 'darwin').asset.name, 'Zuu-Tinvaak-Dovah-0.3.0-mac.dmg');
  assert.equal(u.readRelease(release(), 'linux').asset, null);
  assert.equal(u.readRelease(release(), 'linux').version, '0.3.0');
});

test('refuses a file it cannot check, or one from anywhere but this repository', () => {
  const noDigest = release();
  delete noDigest.assets[0].digest;
  assert.equal(u.readRelease(noDigest, 'win32').asset, null);
  const elsewhere = release();
  elsewhere.assets[0].browser_download_url = 'https://example.com/Zuu-Tinvaak-Dovah-0.3.0-windows-setup.exe';
  assert.equal(u.readRelease(elsewhere, 'win32').asset, null);
  const oldFile = release();
  oldFile.assets[0].name = 'Zuu-Tinvaak-Dovah-0.2.0-windows-setup.exe';
  assert.equal(u.readRelease(oldFile, 'win32').asset, null);
  assert.throws(() => u.readRelease({ tag_name: 'latest' }, 'win32'), u.UpdateError);
});

test('says whether the release is newer than this program', async () => {
  const r = await u.check({ fetch: answer(200, release()), current: '0.2.0', platform: 'win32' });
  assert.equal(r.newer, true);
  assert.equal(r.version, '0.3.0');
  const same = await u.check({ fetch: answer(200, release()), current: '0.3.0', platform: 'win32' });
  assert.equal(same.newer, false);
  const ahead = await u.check({ fetch: answer(200, release()), current: '0.4.0', platform: 'darwin' });
  assert.equal(ahead.newer, false);
});

test('explains each way the check can fail', async () => {
  const msg = async (fetch) => (await u.check({ fetch, current: '0.2.0', platform: 'win32' }).catch((e) => e)).message;
  assert.match(await msg(async () => { throw new TypeError('offline'); }), /Could not reach GitHub/);
  assert.match(await msg(answer(403, '{}', { 'x-ratelimit-remaining': '0' })), /limiting requests/);
  assert.match(await msg(answer(429, '{}')), /limiting requests/);
  assert.match(await msg(answer(404, '{}')), /no release/);
  assert.match(await msg(answer(500, '{}')), /answered 500/);
  assert.match(await msg(answer(200, 'not json')), /could not be read/);
});

test('downloads a file and keeps it only if its size and checksum match', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ztd-dl-'));
  const body = crypto.randomBytes(300000);
  const asset = { name: 'x.exe', size: body.length, url: `${DL}x.exe`, sha256: sha(body) };
  const seen = [];
  const dest = path.join(dir, 'x.exe');
  await u.download({ fetch: async () => new Response(body), asset, dest, onProgress: (r, t) => seen.push([r, t]) });
  assert.deepEqual(fs.readFileSync(dest), body);
  assert.deepEqual(seen.at(-1), [body.length, body.length]);

  const bad = path.join(dir, 'bad.exe');
  await assert.rejects(u.download({ fetch: async () => new Response(body), asset: { ...asset, sha256: 'f'.repeat(64) }, dest: bad }), /did not match/);
  assert.equal(fs.existsSync(bad), false);
  await assert.rejects(u.download({ fetch: async () => new Response(body), asset: { ...asset, size: 10 }, dest: bad }), /larger than GitHub said/);
  assert.equal(fs.existsSync(bad), false);
  await assert.rejects(u.download({ fetch: async () => new Response('', { status: 404 }), asset, dest: bad }), /answered 404/);
});

test('finds the Mac app bundle, and replaces it only where it may', () => {
  assert.equal(u.macBundle("/Applications/Zu'u Tinvaak Dovah.app/Contents/MacOS/Zu'u Tinvaak Dovah"), "/Applications/Zu'u Tinvaak Dovah.app");
  assert.equal(u.macBundle('/usr/bin/node'), null);
  const ok = () => undefined;
  const no = () => {
    throw new Error('EACCES');
  };
  assert.equal(u.macCanReplace('/Applications/A.app', ok), true);
  assert.equal(u.macCanReplace('/Applications/A.app', no), false);
  assert.equal(u.macCanReplace('/Volumes/Zu\'u Tinvaak Dovah 0.2.0/A.app', ok), false);
  assert.equal(u.macCanReplace('/private/var/folders/x/AppTranslocation/1/d/A.app', ok), false);
  assert.equal(u.macCanReplace(null, ok), false);
});

test('gives the Windows installer the flags for a silent update that reopens the program', () => {
  assert.deepEqual(u.WINDOWS_INSTALLER_ARGS, ['--updated', '/S', '--force-run']);
});

/* ---------- the Mac swap script, with stand-ins for macOS's tools ---------- */

/** A folder with stand-in hdiutil, ditto and open, an "image" holding the new app, and the old app in place. */
function stage({ dittoFails = false, attachFails = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ztd-swap-'));
  const bin = path.join(root, 'bin');
  const image = path.join(root, 'image');
  const apps = path.join(root, 'Applications');
  fs.mkdirSync(bin);
  fs.mkdirSync(path.join(image, 'Z.app', 'Contents'), { recursive: true });
  fs.writeFileSync(path.join(image, 'Z.app', 'Contents', 'version'), 'new');
  fs.mkdirSync(path.join(apps, 'Z.app', 'Contents'), { recursive: true });
  fs.writeFileSync(path.join(apps, 'Z.app', 'Contents', 'version'), 'old');
  const log = path.join(root, 'log');
  const tool = (name, body) => fs.writeFileSync(path.join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  tool(
    'hdiutil',
    attachFails
      ? 'echo "hdiutil $1" >> "$FAKE_LOG"; [ "$1" = attach ] && exit 1; exit 0'
      : 'echo "hdiutil $1" >> "$FAKE_LOG"\nif [ "$1" = attach ]; then prev=""; for a; do [ "$prev" = -mountpoint ] && mnt="$a"; prev="$a"; done; cp -R "$FAKE_IMAGE"/. "$mnt"/; fi',
  );
  tool('ditto', dittoFails ? 'exit 1' : 'cp -R "$1" "$2"');
  tool('open', 'echo "open $1" >> "$FAKE_LOG"');
  const script = path.join(root, 'update.sh');
  fs.writeFileSync(script, u.MAC_SCRIPT, { mode: 0o755 });
  const dmg = path.join(root, 'new.dmg');
  fs.writeFileSync(dmg, 'image');
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, FAKE_IMAGE: image, FAKE_LOG: log, TMPDIR: root };
  const target = path.join(apps, 'Z.app');
  const version = () => fs.readFileSync(path.join(target, 'Contents', 'version'), 'utf8');
  const logged = () => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '');
  return { root, script, dmg, env, target, apps, version, logged };
}
const deadPid = () => spawnSync(process.execPath, ['-e', '0']).pid;

test('the Mac swap puts the new app in place and leaves nothing behind', { skip: process.platform === 'win32' }, () => {
  const s = stage();
  const r = spawnSync('/bin/sh', [s.script, String(deadPid()), s.dmg, s.target, '1'], { env: s.env, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(s.version(), 'new');
  assert.deepEqual(fs.readdirSync(s.apps), ['Z.app']);
  assert.equal(fs.existsSync(s.dmg), false);
  assert.match(s.logged(), /hdiutil attach[\s\S]*hdiutil detach/);
  assert.match(s.logged(), new RegExp(`open ${s.target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
});

test('the Mac swap waits for the program to close first', { skip: process.platform === 'win32' }, async () => {
  const s = stage();
  const sleeper = spawn('sleep', ['0.8']);
  const started = Date.now();
  const r = await new Promise((resolve) => {
    const p = spawn('/bin/sh', [s.script, String(sleeper.pid), s.dmg, s.target, '0'], { env: s.env });
    p.on('exit', (code) => resolve(code));
  });
  assert.equal(r, 0);
  assert.ok(Date.now() - started >= 700, 'it did not wait');
  assert.equal(s.version(), 'new');
  assert.doesNotMatch(s.logged(), /^open /m);
});

test('the Mac swap keeps the old app when copying fails, and reopens it', { skip: process.platform === 'win32' }, () => {
  const s = stage({ dittoFails: true });
  const r = spawnSync('/bin/sh', [s.script, String(deadPid()), s.dmg, s.target, '1'], { env: s.env, encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.equal(s.version(), 'old');
  assert.deepEqual(fs.readdirSync(s.apps), ['Z.app']);
  assert.match(s.logged(), /hdiutil detach/);
  assert.match(s.logged(), /open /);
});

test('the Mac swap keeps the old app when the disk image will not open', { skip: process.platform === 'win32' }, () => {
  const s = stage({ attachFails: true });
  const r = spawnSync('/bin/sh', [s.script, String(deadPid()), s.dmg, s.target, '1'], { env: s.env, encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.equal(s.version(), 'old');
  assert.match(s.logged(), /open /);
});
