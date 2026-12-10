// SPDX-License-Identifier: GPL-3.0-or-later
// Updating the program from the project's Releases page on GitHub (docs/decisions-log.md item 28).
// Nothing here runs unless the person presses "Check for updates": the program never checks by itself.
// A download is used only if its SHA-256 matches the digest GitHub reports for that release file.
// This file holds the parts that do not need Electron, so that they can be tested with plain Node (test/).
'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');

const REPO = 'Death7310/Dovahzul';
const LATEST = `https://api.github.com/repos/${REPO}/releases/latest`;
const PAGE = `https://github.com/${REPO}/releases/latest`;
/** Every release file must be one of this repository's own release downloads. */
const DOWNLOADS = `https://github.com/${REPO}/releases/download/`;
/** The end of each system's file name in a release (see .github/workflows/programs.yml). */
const SUFFIX = { win32: '-windows-setup.exe', darwin: '-mac.dmg' };
const HEADERS = { Accept: 'application/vnd.github+json', 'User-Agent': 'zuu-tinvaak-dovah-updater', 'X-GitHub-Api-Version': '2022-11-28' };

class UpdateError extends Error {}

/** Compares two versions "x.y.z" (a leading v allowed): 1 if a is newer, -1 if older, 0 if the same. */
function compareVersions(a, b) {
  const parse = (v) => {
    const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(v).trim());
    if (!m) throw new UpdateError(`"${v}" is not a version number.`);
    return m.slice(1).map(Number);
  };
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return x[i] > y[i] ? 1 : -1;
  return 0;
}

/**
 * Reads GitHub's answer for the latest release: its version, its page, and the file for this system with its size
 * and SHA-256. The file is null if the release has none for this system, or none that can be checked.
 */
function readRelease(json, platform) {
  const tag = json && typeof json.tag_name === 'string' ? json.tag_name : '';
  if (!/^v?\d+\.\d+\.\d+$/.test(tag)) throw new UpdateError('The latest release on GitHub has no version number this program can read.');
  const version = tag.replace(/^v/, '');
  const page = typeof json.html_url === 'string' && json.html_url.startsWith(`https://github.com/${REPO}/`) ? json.html_url : PAGE;
  const suffix = SUFFIX[platform];
  let asset = null;
  if (suffix) {
    const a = (Array.isArray(json.assets) ? json.assets : []).find((x) => x && typeof x.name === 'string' && x.name.endsWith(`-${version}${suffix}`));
    const sha = a && typeof a.digest === 'string' ? /^sha256:([0-9a-f]{64})$/.exec(a.digest) : null;
    const url = a && typeof a.browser_download_url === 'string' ? a.browser_download_url : '';
    if (a && sha && url.startsWith(DOWNLOADS) && Number.isSafeInteger(a.size) && a.size > 0) asset = { name: a.name, size: a.size, url, sha256: sha[1] };
  }
  return { version, page, asset };
}

/** What a failed answer from GitHub means, in plain words. */
function answerError(status, headers) {
  const get = (h) => (headers && typeof headers.get === 'function' ? headers.get(h) : null);
  if (status === 429 || (status === 403 && get('x-ratelimit-remaining') === '0')) {
    return new UpdateError('GitHub is limiting requests from this network. Try again in an hour.');
  }
  if (status === 404) return new UpdateError('There is no release on GitHub yet.');
  return new UpdateError(`GitHub answered ${status}. Try again later.`);
}

/**
 * Asks GitHub for the latest release. `fetch` is Electron's net.fetch in the program (it follows the system's proxy
 * settings), or any fetch in the tests. Resolves to { version, page, asset, newer }.
 */
async function check({ fetch, current, platform }) {
  let res;
  try {
    res = await fetch(LATEST, { headers: HEADERS, cache: 'no-store' });
  } catch {
    throw new UpdateError('Could not reach GitHub. Check the connection and try again.');
  }
  if (!res.ok) throw answerError(res.status, res.headers);
  let json;
  try {
    json = await res.json();
  } catch {
    throw new UpdateError("GitHub's answer could not be read. Try again later.");
  }
  const release = readRelease(json, platform);
  return { ...release, newer: compareVersions(release.version, current) > 0 };
}

/**
 * Downloads a release file to `dest`, checking its size and SHA-256 against what GitHub reported. A file that does not
 * match is deleted. `onProgress(received, total)` is called as it arrives.
 */
async function download({ fetch, asset, dest, onProgress = () => {} }) {
  let res;
  try {
    res = await fetch(asset.url, { headers: { 'User-Agent': HEADERS['User-Agent'] }, cache: 'no-store' });
  } catch {
    throw new UpdateError('The download could not start. Check the connection and try again.');
  }
  if (!res.ok || !res.body) throw new UpdateError(`The download failed: GitHub answered ${res.status}.`);
  const hash = crypto.createHash('sha256');
  const out = fs.createWriteStream(dest);
  let received = 0;
  let last = 0;
  try {
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.length;
      if (received > asset.size) throw new UpdateError('The download is larger than GitHub said it would be; nothing was installed.');
      hash.update(value);
      if (!out.write(value)) await new Promise((r) => out.once('drain', r));
      const now = Date.now();
      if (now - last > 200) {
        last = now;
        onProgress(received, asset.size);
      }
    }
    await new Promise((resolve, reject) => out.end((e) => (e ? reject(e) : resolve())));
  } catch (e) {
    out.destroy();
    fs.rmSync(dest, { force: true });
    throw e instanceof UpdateError ? e : new UpdateError('The download was interrupted. Try again.');
  }
  onProgress(received, asset.size);
  if (received !== asset.size || hash.digest('hex') !== asset.sha256) {
    fs.rmSync(dest, { force: true });
    throw new UpdateError("The download did not match GitHub's checksum, so nothing was installed. Try again.");
  }
  return dest;
}

/** The arguments that make the Windows installer (electron-builder's NSIS) update silently and open the program after. */
const WINDOWS_INSTALLER_ARGS = ['--updated', '/S', '--force-run'];

/** The .app bundle a Mac program runs from, given its executable path; null if it is not in a bundle. */
function macBundle(exePath) {
  const m = /^(.*?\.app)\/Contents\/MacOS\/[^/]+$/.exec(exePath);
  return m ? m[1] : null;
}

/**
 * Can the Mac program replace itself where it is? Not when it runs from the disk image, from a place macOS has moved it
 * to for safety (App Translocation), or from a folder the person cannot write to. Then the disk image is opened instead.
 */
function macCanReplace(bundle, access = fs.accessSync) {
  if (!bundle || bundle.startsWith('/Volumes/') || bundle.includes('/AppTranslocation/')) return false;
  try {
    access(require('node:path').dirname(bundle), fs.constants.W_OK);
    access(bundle, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * The Mac helper, run detached once the program has asked to quit: waits for it to close, copies the new app out of the
 * disk image beside the old one, swaps them (putting the old one back if anything fails), and opens the app again.
 * Arguments: the program's process id, the disk image, the .app to replace, and 1 to open it after (0 in tests).
 */
const MAC_SCRIPT = `#!/bin/sh
# Zu'u Tinvaak Dovah: put a downloaded version in place of this one (desktop/update.cjs).
pid="$1"; dmg="$2"; target="$3"; reopen="\${4:-1}"
say() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*"; }
n=0
while kill -0 "$pid" 2>/dev/null; do
  n=$((n + 1)); if [ "$n" -gt 600 ]; then say "the program did not close"; exit 1; fi
  sleep 0.2
done
mnt=$(mktemp -d "\${TMPDIR:-/tmp}/ztd-update.XXXXXX") || exit 1
if ! hdiutil attach -nobrowse -readonly -noautoopen -mountpoint "$mnt" "$dmg" >/dev/null; then
  say "could not open the disk image"; rmdir "$mnt"; [ "$reopen" = 1 ] && open "$target"; exit 1
fi
src=$(find "$mnt" -maxdepth 1 -name '*.app' -type d | head -n 1)
ok=0
if [ -n "$src" ]; then
  rm -rf "$target.new"
  if ditto "$src" "$target.new"; then
    rm -rf "$target.old"
    if mv "$target" "$target.old"; then
      if mv "$target.new" "$target"; then ok=1; rm -rf "$target.old"; else mv "$target.old" "$target"; fi
    fi
  fi
  rm -rf "$target.new"
fi
hdiutil detach "$mnt" -quiet || hdiutil detach "$mnt" -force -quiet
rmdir "$mnt" 2>/dev/null
rm -f "$dmg"
[ "$reopen" = 1 ] && open "$target"
if [ "$ok" = 1 ]; then say "updated"; else say "not updated; the old version is kept"; exit 1; fi
`;

module.exports = {
  REPO,
  LATEST,
  PAGE,
  UpdateError,
  compareVersions,
  readRelease,
  check,
  download,
  WINDOWS_INSTALLER_ARGS,
  macBundle,
  macCanReplace,
  MAC_SCRIPT,
};
