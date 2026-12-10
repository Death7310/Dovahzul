// SPDX-License-Identifier: GPL-3.0-or-later
// End-to-end check of the built app in Chromium: every screen, search, reading, switches, backup and restore, offline reload.
// Usage: npm run build && npm run smoke [-- --shots <dir>]
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const shotsAt = process.argv.indexOf('--shots');
const SHOTS = shotsAt > 0 ? process.argv[shotsAt + 1] : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  let file = join(DIST, path);
  try {
    if (statSync(file).isDirectory()) file = join(file, 'index.html');
    const body = readFileSync(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://localhost:${server.address().port}/`;

const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures.push(what);
};

const browser = await chromium.launch();
try {
  for (const view of [
    { name: 'phone', viewport: { width: 390, height: 844 } },
    { name: 'desktop', viewport: { width: 1280, height: 900 } },
  ]) {
    const context = await browser.newContext({ viewport: view.viewport, deviceScaleFactor: 1, acceptDownloads: true });
    const page = await context.newPage();
    const errors = [];
    const outside = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`));
    page.on('request', (r) => !r.url().startsWith(base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:') && outside.push(r.url()));
    const shot = async (n) => SHOTS && page.screenshot({ path: join(SHOTS, `${view.name}-${n}.png`), fullPage: false });
    const go = async (hash) => {
      await page.goto(`${base}#${hash}`);
      await page.waitForSelector('main h1');
    };

    await go('/');
    check(await page.getByRole('complementary', { name: 'Notice' }).isVisible(), `${view.name}: the notice shows on first run`);
    await shot('home-notice');
    await page.getByRole('button', { name: 'I understand' }).click();
    await page.reload();
    await page.waitForSelector('main h1');
    check((await page.getByRole('complementary', { name: 'Notice' }).count()) === 0, `${view.name}: the notice stays closed after a reload`);
    await shot('home');

    await go('/dictionary?q=dovah');
    check((await page.locator('.word-list a').first().locator('.w-display').textContent()) === 'Dovah', `${view.name}: search "dovah" finds Dovah first`);
    await shot('dictionary');
    await go('/dictionary?q=dragon');
    check((await page.locator('.word-list .w-display', { hasText: /^Dovah$/ }).count()) === 1, `${view.name}: search "dragon" finds Dovah`);
    await go("/word/thu'um");
    check((await page.locator('h1').textContent()) === "Thu'um", `${view.name}: the word page of Thu'um opens`);
    await shot('word');
    await go('/word/niist');
    check(await page.getByText('Coined for this project').first().isVisible(), `${view.name}: a coined word shows its label`);
    await go('/word/thurri');
    check(await page.getByText('This is a recorded spelling of').isVisible(), `${view.name}: a variant points to its standard word`);
    await go('/word/pahklok');
    check(await page.getByRole('heading', { name: 'Also written' }).isVisible() && (await page.getByRole('link', { name: 'Pahlok' }).count()) > 0, `${view.name}: a dialect form links to the other spelling`);
    await shot('dialect');

    await go('/runes');
    check((await page.locator('.rune-chart li').count()) === 34, `${view.name}: the chart shows 34 runes`);
    check((await page.locator('svg[data-standin]').count()) === 0, `${view.name}: every rune is drawn, none is a stand-in`);
    await shot('runes');
    await go('/runes/convert');
    await page.getByLabel('Type in Latin letters').fill("thu'um");
    const runes = await page.locator('.converter-out svg.rune').evaluateAll((els) => els.map((e) => e.getAttribute('data-rune')).join(' '));
    check(runes === 'T H U U M', `${view.name}: thu'um converts to T H U U M (got ${runes})`);
    await shot('convert');
    await go('/runes/practice');
    const asked = await page.locator('.practice-q svg.rune').getAttribute('data-rune');
    check(asked !== null, `${view.name}: practice opens and asks a rune`);
    await page.locator('.choices').getByRole('button', { name: (asked ?? '').toLowerCase(), exact: true }).click();
    check((await page.locator('.practice-card [role=status]').textContent())?.startsWith('Right.') === true, `${view.name}: naming the rune right is marked right`);
    check((await page.locator('.choice.right').count()) === 1 && (await page.locator('.choice.wrong').count()) === 0, `${view.name}: the right choice is marked, nothing marked wrong`);
    await shot('practice');
    await page.getByRole('button', { name: 'Next' }).click();
    check((await page.locator('.practice-card [role=status]').count()) === 0 && (await page.locator('.practice-q svg.rune').count()) === 1, `${view.name}: Next asks a new rune`);

    await go('/read');
    check((await page.locator('.text-list li').count()) === 64, `${view.name}: the read list shows 64 inscriptions`);
    await shot('read');
    await go('/read/ww-animal-allegiance-1');
    const words = page.locator('.ins-word');
    check((await words.count()) > 10, `${view.name}: an inscription shows its words`);
    check((await page.locator('.inscription svg.rune').count()) > 30, `${view.name}: the inscription is drawn in runes`);
    await words.nth(3).click();
    check(await page.locator('.explain').isVisible(), `${view.name}: tapping a word opens its explanation`);
    await shot('text');

    // Learn: the overview, lesson 1 from start to finish, a text lesson built up word by word, and review.
    await go('/learn');
    check((await page.locator('.lesson-list li').count()) > 50, `${view.name}: the course lists its lessons`);
    await shot('learn');
    await page.getByRole('link', { name: /^Start: lesson 1,/ }).click();
    await page.waitForSelector('.wc');
    await shot('lesson-rune');
    let steps = 0;
    for (; steps < 120; steps += 1) {
      if (await page.getByRole('heading', { name: 'Lesson finished' }).count()) break;
      const result = page.locator('.ex-result');
      if (await result.count()) {
        await result.getByRole('button', { name: 'Next' }).click();
        continue;
      }
      const right = page.locator('.ex [data-correct="1"]');
      if (await right.count()) {
        await right.first().click();
        continue;
      }
      const tiles = page.locator('.ex .tiles [data-step]');
      if (await tiles.count()) {
        const order = await tiles.evaluateAll((els) => els.map((e, i) => [Number(e.getAttribute('data-step')), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]));
        for (const i of order) await tiles.nth(i).click();
        await page.locator('.ex').getByRole('button', { name: 'Check' }).click();
        continue;
      }
      for (const name of ['Next', 'Go on', 'Finish the lesson']) {
        const b = page.getByRole('button', { name, exact: true });
        if (await b.count()) {
          await b.first().click();
          break;
        }
      }
    }
    check((await page.getByRole('heading', { name: 'Lesson finished' }).count()) === 1, `${view.name}: lesson 1 can be worked through to the end (${steps} steps)`);
    check((await page.getByText(/\d+ of \d+ answers right/).count()) === 1, `${view.name}: the lesson reports a score`);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ztd.course.v1') ?? '{}'));
    check(!!saved.done?.['1'] && Object.keys(saved.items ?? {}).length >= 5, `${view.name}: finishing the lesson is saved with its runes and words`);
    check(Object.values(saved.items ?? {}).every((s) => s.box >= 1), `${view.name}: every item answered right is due for review later`);
    await go('/learn');
    check(await page.getByRole('link', { name: /^Continue: lesson 2,/ }).isVisible(), `${view.name}: the overview offers lesson 2 next`);
    await go('/learn/8');
    check((await page.locator('.cl-line .cl-word').count()) >= 3, `${view.name}: lesson 8 shows its first line word by word`);
    await page.getByRole('button', { name: 'Build it up' }).click();
    check((await page.locator('.wc-new').count()) >= 1 && (await page.locator('.cl-gloss:not(.cl-hidden)').count()) === 1, `${view.name}: building up shows the first word's card and gloss`);
    await shot('lesson-build');
    for (let i = 0; i < 6 && (await page.getByRole('button', { name: 'Next word' }).count()); i += 1) await page.getByRole('button', { name: 'Next word' }).click();
    await page.getByRole('button', { name: 'The whole line' }).click();
    check(await page.locator('.cl-english').isVisible(), `${view.name}: the whole line shows its translation`);
    await shot('lesson-line');
    await go('/learn/review');
    check(await page.getByText('Nothing is due for review today.').isVisible(), `${view.name}: nothing is due on the day of the lesson`);

    await go('/translate');
    check((await page.locator('main h1').textContent()) === 'Translator', `${view.name}: the translator opens`);
    const english = page.getByLabel('English', { exact: true });
    const latinOut = page.locator('.tr-latin');
    await english.fill('I am the Dragonborn.');
    check((await latinOut.textContent()) === "Zu'u los Dovahkiin.", `${view.name}: "I am the Dragonborn." drafts as Zu'u los Dovahkiin.`);
    check((await page.locator('.tr-draft svg.rune').count()) >= 10, `${view.name}: the draft is drawn in runes`);
    check(await page.getByText('A draft by rule, not a line from the game.').isVisible(), `${view.name}: the draft is labelled as a draft`);
    await shot('translate-english');
    await english.fill('The computer is broken.');
    check((await latinOut.textContent()) === '[computer] los krent.' && (await page.locator('.tr-draft .tr-gap').count()) === 1, `${view.name}: a word the dictionary lacks is a gap, not a made word`);
    await english.fill('I know her.');
    await page.getByRole('group', { name: 'Words for “her”' }).getByRole('button', { name: 'Ek', exact: true }).click();
    check((await latinOut.textContent()) === "Zu'u [know] ek.", `${view.name}: choosing another offered word changes the draft`);
    await english.fill('Ulfric fought in the war.');
    await page.getByRole('button', { name: 'It is a name: keep it as written' }).click();
    check((await latinOut.textContent()) === 'Ulfric drey krif ko kein.', `${view.name}: a gap can be kept as a name`);
    await page.getByRole('button', { name: 'Read it word by word' }).click();
    check((await page.getByLabel('Dragon language, in Latin letters').inputValue()) === 'Ulfric drey krif ko kein.' && /did fight in war/.test((await page.locator('.cl-english').first().textContent()) ?? ''), `${view.name}: the draft opens in Dragon to English`);
    await page.getByRole('button', { name: 'English → Dragon' }).click();
    check((await english.inputValue()) === 'Ulfric fought in the war.', `${view.name}: switching back keeps the English`);
    await go('/translate?from=dragon&q=Fus%20Ro%20Dah');
    check(/force balance push/.test((await page.locator('.cl-english').first().textContent()) ?? ''), `${view.name}: Fus Ro Dah reads as force balance push`);
    check(await page.getByText('This line is in the game').isVisible(), `${view.name}: a line from the game is recognised`);
    await shot('translate-dragon');

    await go('/settings');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.getByRole('button', { name: 'Check for updates' }).click();
    await page.locator('.update-status').filter({ hasText: /\S/ }).waitFor({ timeout: 10000 }).catch(() => undefined);
    const updateSaid = (await page.locator('.update-status').textContent()) ?? '';
    check(/^You have the newest version/.test(updateSaid), `${view.name}: Check for updates asks the app's own site and answers (${updateSaid})`);
    await shot('settings');
    const before = await page.evaluate(() => document.title);
    await page.getByLabel(/This project's additions/).uncheck();
    await go('/dictionary?q=niist');
    check((await page.locator('.word-list li').count()) === 0, `${view.name}: switching off the project's additions hides coined words`);
    await go('/settings');
    await page.getByLabel(/The game's own content/).uncheck();
    await page.getByLabel(/This project's additions/).check();
    await go('/dictionary');
    const shown = await page.locator('.count').textContent();
    check(shown === '6 words', `${view.name}: with the game's content off only the 6 coined words show (got ${shown})`);
    await go('/settings');
    await page.getByLabel(/The game's own content/).check();

    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a backup file' }).click()]);
    const backupPath = await download.path();
    const backup = JSON.parse(readFileSync(backupPath, 'utf8'));
    check(backup.app === 'zuu-tinvaak-dovah' && backup.kind === 'backup', `${view.name}: backup produces a file`);
    check(!!backup.course?.done?.['1'], `${view.name}: the backup holds the course progress`);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForSelector('main h1');
    await page.getByRole('button', { name: 'I understand' }).click();
    await page.setInputFiles('input[type=file]', backupPath);
    const msg = page.locator('p.note[role=status]');
    await msg.waitFor({ timeout: 5000 }).catch(() => undefined);
    const said = (await msg.count()) ? await msg.textContent() : '(no message)';
    check(/^Restored the backup/.test(said ?? ''), `${view.name}: restore accepts the file (${said})`);

    await go('/about');
    check(await page.getByText('Unofficial fan project.').first().isVisible(), `${view.name}: About shows the notice`);
    await shot('about');
    check(before !== '', `${view.name}: the page has a title`);

    // Offline: once the service worker controls the page, a reload with the network off still works.
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
    await context.setOffline(true);
    await page.reload();
    await page.waitForSelector('main h1');
    await go('/read/ww-dismay-1');
    check((await page.locator('.ins-word').count()) > 5, `${view.name}: reloads and reads an inscription with the network off`);
    await context.setOffline(false);

    const real = errors.filter((e) => !(e.includes('request failed') && e.includes('net::ERR_INTERNET_DISCONNECTED')));
    check(real.length === 0, `${view.name}: no console errors or failed requests${real.length ? `: ${real.slice(0, 5).join(' | ')}` : ''}`);
    check(outside.length === 0, `${view.name}: no request to any other site${outside.length ? `: ${outside.slice(0, 5).join(' ')}` : ''}`);
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
if (SHOTS) writeFileSync(join(SHOTS, 'README.txt'), 'Screenshots from tests/smoke.mjs\n');
console.log(failures.length ? `\n${failures.length} check(s) failed` : '\nall checks passed');
process.exit(failures.length ? 1 : 0);
