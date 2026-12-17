# Zu'u Tinvaak Dovah: how the app is built

The first release: a reader and reference that installs from the browser and then runs with no connection. Later it is to be wrapped as standalone programs for Windows, Mac and Android, so nothing assumes a server. `src/types.ts` holds the exact form of every contract below; this file says what they mean.

## 1. Commands

| Command | What it does |
|---|---|
| `npm run packs` | Builds the four data packs and the manifest from `../research/data/` into `public/packs/` |
| `npm run dev` | Packs, then the development server |
| `npm run build` | Packs, type check, production build into `dist/` |
| `npm run build:without-game-texts` | The same, leaving the game's texts out. The app works without them |
| `npm test` | Packs, then the unit tests (vitest) |
| `npm run smoke` | After a build: drives `dist/` in Chromium at phone and desktop width, including an offline reload |

Stack: Node 22, TypeScript (strict), Vite, Preact, vitest, vite-plugin-pwa. Dependencies are pinned to exact versions. Nothing fetches anything at run time except the app's own files; the built page carries a content security policy that enforces it.

## 2. Layout

| Path | What |
|---|---|
| `scripts/build-packs.mjs` | Research data to packs. Deterministic; prints notes on anything in the data that did not fit |
| `scripts/render-glyph-sheet.ts` | Draws every rune on one sheet, for checking the drawings by eye |
| `public/packs/` | The packs (generated, not committed) |
| `src/types.ts` | Every shared type and constant |
| `src/engine/` | Pure functions, no DOM: word key, spelling units, runes, dictionary join, analysis, search; the course, its questions and the review schedule (`course.ts`, `exercises.ts`, `schedule.ts`); the translator (`translate.ts`) |
| `src/glyphs/` | `Rune` and `RuneText`, drawn from the project's own claw marks (`glyphs.json`, `shapes.ts`) |
| `src/store/` | Settings, practice progress, course progress, backup and restore, storage persistence, pack loading, `useApp()` |
| `src/ui/` | One folder per part: `home`, `learn`, `dictionary`, `translate`, `read`, `runes`, `settings`, `about`, plus `shell` and `common` |
| `tests/` | Unit tests, and `smoke.mjs` for the browser |

## 3. The word key

One rule, in `src/engine/key.ts` and repeated in `scripts/build-packs.mjs`: NFC, lower case, curly apostrophes to `'`, trim, spaces to `-`, then drop everything but `a`–`z`, `'` and `-`. `"Thu'um"` → `thu'um`; `"Vo-"` → `vo-`. Every pack joins on it.

## 4. The packs

Each kind of material is in its own file with its own terms (NOTICE.md):

| File | Holds | Terms |
|---|---|---|
| `project.json` | Every entry with its label, kind and switch; variants; parts of recorded forms; the six coined words; the endings the analyser knows; spelling and apostrophe rules; grammar rulings (the project's own examples only); rune sounds; label notes | CC BY-NC-SA 4.0 |
| `thuum.json` | Per word: the Fifth Edition's definition, sources cited, word type and roles, pronunciation, doubts, and its commentary marked as commentary | Non-commercial, credit to Thuum.org |
| `wiki.json` | Per word: the wiki editors' wording and wiki-only senses; per inscription: the translation and whether the game itself gives it; per dragon line (`sayings`): the editors' translation and its page; page revisions; names the wiki reads in game text | CC BY-SA 2.5 |
| `game-texts.json` | The 64 distinct word-wall inscriptions exactly as recorded, in the wiki's rune-case; the lines dragons speak (`sayings`: speaker, line, game) and the three-word shouts (`shouts`). Dragon text only, no English. Removable | No licence claimed |
| `manifest.json` | Version, counts, and per pack its source, credit, licence and SHA-256; the research files read, with their SHA-256 | |

How the meaning of record is credited: the builder compares the meaning of record in `meanings.json` with the Fifth Edition's definition, then with the wiki's wording. The first that matches is the pack it is credited to (`meaningFrom` `thuum` or `wiki`). Where neither matches exactly (a meaning combined from two headings, a corrected misprint, a choice ruled individually), the text is the project's (`meaningFrom: 'project'`) and the word page says it was chosen from the sources shown.

How the packs join: `buildDictionary(packs, switches)` makes one `DictEntry` per project entry the switches allow, with its Thuum.org and wiki records attached. "This project's additions" governs the coined words; "the game's own content" governs everything else and the inscriptions.

Changes to the contracts made while building, recorded here:
- `WikiPack.names` and `Dictionary.names`: names the wiki reads in game text that the dictionary does not list, so that the reader can say "a name" instead of "not yet explained".
- `Analysis.entry` may be null for a name that is not an entry.
- `ProjectEntry.meaning` also holds the project's text where `meaningFrom` is `project` for a word that is not coined (see above).

## 5. The engine (`src/engine/index.ts`, checked against `EngineApi`)

- `units(word)`: the spelling units of `tools/analysis/phonotactics.py`, tested against that script's output for every dictionary word.
- `latinToRunes(text)`: longest match over the nine pairs (`aa ah ei ey ii ir oo uu ur`), else one rune per letter. An apostrophe between letters is a break: the runes either side stay separate (`thu'um` → T H U U M; `tiid` → T II D). No rune for `c`, digits or marks: shown as written.
- `runesToLatin(tokens)`: two separate U runes, or two separate I runes, in a row are read back with an apostrophe.
- `parseRuneCase(text)`: the wiki's rune-case, upper case one rune, a lower-case pair one rune, exactly as written.
- `analyseToken(token, dict)`, in this order: the dictionary (word, recorded variant, spelling without its apostrophe, recorded form, name); one ending by rule, or a plural then a possessive (`-i`, `-i'il`/`-iil`, `-i'i`/`-ii`, `-u`, `-aan`, plural by doubling plus e, `-a`/`-ha` on verbs only); the prefix `vo-`; hyphenated parts; a name the wiki reads; last, a mechanical cut into two or three dictionary words, labelled a guess. Anything else is "not yet explained". It never invents a meaning and never throws.
- `searchDictionary`: by spelling (with or without apostrophes) and by meaning, further senses and the wiki's wording; ranked exact, starts with, whole word, anywhere.

Measured on the 64 inscriptions (1,122 words): 1,108 read directly from the dictionary, 9 by rule, 5 not yet explained (`ahtiir`, `bormahil`, `draa`, `moron`, `unlaad`).

## 6. Runes

`Rune` draws one rune as inline SVG in a 100 × 100 box, in the current text colour, scaling with the font size, with its Latin letters as its accessible name. `RuneText` draws a run of rune tokens with one accessible name for the whole.

Each rune in `src/glyphs/glyphs.json` is a list of claw marks; `src/glyphs/shapes.ts` turns each mark into a path. There are six kinds of mark: a rising slash, a falling slash, a nail (flat head, tapering stem; a tick is a small one), a stem standing on a foot, a level bar (thick at the right; `rbar` thick at the left) and the dot. The shapes are the project's own. Only where each mark sits and which way it runs was measured, by eye, from a screenshot of the rune table on the wiki's *Lore:Dragon Alphabet* page that the owner supplied in December 2026 (`source` in the file says so). The screenshot is not in the repository, and no font file or outline data was opened.

To check them by eye, `node --experimental-strip-types scripts/render-glyph-sheet.ts <out.png> [--ref <dir>]` draws all 34 runes on one sheet (next to cropped reference cells, if given) for checking by eye. The tests check that the 34 runes of `research/data/dragon-alphabet.json` are all drawn, that every mark stays inside the box, and that no two runes are drawn alike.

If a rune had no drawing it would show as a dashed stand-in tile with its letters, screens with runes would say so, and practice would stay closed (`GLYPHS_READY`). With all 34 drawn, none of that shows.

## 7. Routes (hash routing, `src/ui/shell/router.ts`)

`#/` home · `#/learn` · `#/learn/<lesson number>` · `#/learn/review` · `#/dictionary?q=&label=` · `#/word/<key>` · `#/translate?from=dragon&q=` (`from` left out for English) · `#/runes` · `#/runes/convert` · `#/runes/practice` · `#/read` · `#/read/<text id>` · `#/settings` · `#/about`. `src/App.tsx` maps each route to its screen.

## 8. The store

Settings, practice progress and course progress live in `localStorage` under `ztd.settings.v1`, `ztd.progress.v1` and `ztd.course.v1`; nothing else is written to the device. Both switches are on by default. Practice moves a rune up one box (0–5) when answered right and back to box 0 when wrong; the next group of five runes opens when every rune so far is in box 2 or higher, commonest in inscriptions first (O N R K L, then AH D AA S U). A backup is a JSON file, `zuu-tinvaak-dovah-backup-YYYY-MM-DD.json`, holding the settings, practice progress and course progress (an older backup without the course still restores, and leaves the course as it is); a damaged field is repaired to its default, and a newer format is refused in plain words. Settings show whether the browser has granted persistent storage and can ask for it.

## 9. Offline

The service worker precaches the app and all packs. After the first visit the app reloads and works with the network off (checked by `npm run smoke`). The base path is relative, so the app works from a sub-path and inside a wrapped program.

## 10. Publishing

`.github/workflows/pages.yml` runs `npm ci`, `npm test` and `npm run build` on every push to the default branch that touches `app/` or `research/data/`, and publishes `app/dist/` on GitHub Pages (<https://death7310.github.io/Dovahzul/>). Pages must be switched on once by the repository owner, with GitHub Actions as its source.

## 11. The programs

`npm run build:native` builds the same app into `dist-native/` without the service worker, for the programs, which carry their files with them.

- **Windows and Mac** (`../desktop/`): Electron. `main.cjs` serves `dist-native` from inside the program at `app://zuu-tinvaak-dovah/`, a private origin, so fetch, storage and the content security policy work as on the web. It opens one window, sends links to other sites to the system browser, refuses every permission request, and loads nothing from the network; the only outside request it makes is the update check, when the button is pressed (section 14). Built by electron-builder: an NSIS installer for 64-bit Windows, and one `.dmg` for both kinds of Mac (universal), ad-hoc signed. With `ZTD_SELFTEST=<folder>` set, the program opens the main screens and a course lesson, checks them, saves pictures and a report, and quits.
- **Android** (`../android/`): one Java activity with a WebView. Requests for `https://appassets.androidplatform.net/` are answered from the packed files; any other request from the page is refused. The program asks for internet access and for permission to request installs, used only by the update check (section 14). Saving a backup goes through the system's "save to" picker; restoring through its file picker. From Android 11 the page is drawn edge to edge and kept clear of the system bars and the keyboard. Android 7.0 or later.
- **The workflow** `.github/workflows/programs.yml` builds and tests all three on GitHub's machines: the desktop program on Linux, Windows and a Mac with its self-test; the Android program on an Android 15 emulator, checked by the text on screen. Then it publishes a release named after the version in `package.json`, once per version. The Android key is permanent when the repository has the secrets `ANDROID_KEYSTORE_B64` and `ANDROID_KEYSTORE_PASSWORD`; the package must then be signed by the certificate in `../android/signing-certificate-sha256.txt`, or the build stops. Without the secrets each build makes its own key, and the release job refuses to publish it (`../android/SIGNING.md`).

## 12. The course (`src/engine/course.ts`, `exercises.ts`, `schedule.ts`; `src/ui/learn/`)

Why it is built this way, with sources: `docs/decisions-log.md` section 26.

**Building it.** `buildCourse(packs, dict)` is pure and deterministic, and runs once per dictionary (about 0.2 s). From the game texts pack it takes three kinds of text: word walls (line by line), dragon lines (a line, or the parts the wiki splits it into, with the wiki's translation; parts with no English or editorial marks are left out) and shouts (three words; the English is the three meanings in order, and a shout with any word of unknown meaning is left out). Every word is analysed as in the reader (`analyseText`), and each line becomes a `CourseLine` of `CourseWord`s, each with its runes, the dictionary entries it teaches (`keys`: entries with a meaning that are not names, reserved words or endings) and a short gloss (`shortGloss`: the first sense of the meaning of record; endings by their meaning from `ENDING_GLOSS`).

**The order.** Unit 1 is seven rune lessons, five runes each in `RUNE_ORDER` (commonest in inscriptions first), each with up to four real words made only of runes met so far. Then text lessons, each made greedily:
1. Lesson 8 opens with `OPENING_TEXT` (Fus Ro Dah).
2. Up to `WALL_LINES` (3) lines of a word wall: the wall already begun, else the one whose next line is cheapest, keeping `SPOKEN_ROOM` (2) new words free.
3. Dragon lines and shouts, cheapest first, until `MAX_NEW` (6) new words or `MAX_LINES` (6) lines.
4. Up to `MAX_REVIEW_READINGS` (2) texts whose words are all known, for fluency.

A piece's cost is the sum of 1/frequency of its new words, frequency counted over all the dragon text, so common words come first. No lesson brings more than `HARD_NEW` (9) new words. Units after the first are `LESSONS_PER_UNIT` (8) lessons, each with the number of walls whose every word is taught by its end. The tests check that every word of every line is taught in or before its lesson, every line of every text is read, and the course without the game texts is the rune lessons alone.

**Questions** (`exercises.ts`), seeded so the same seed gives the same round: `rune-name`, `rune-pick` (wrong choices are the runes that look most alike, by the overlap of their claw marks), `decode`, `meaning`, `form`, `spell` (rune tiles, with lookalike runes among them), `order` (a line's words, never shown in order) and `translate` (a line in runes, choose its English from lines near it). Every multiple-choice question has its answer among its choices exactly once (tested). A lesson's round: each new rune both ways; each new word decoded (if it uses a new rune), to meaning, and spelled (seven runes or fewer) or chosen by meaning; then each line put in order and translated. A missed question is asked again three questions later, at most twice. A review asks each due item one way, chosen by how often it has been asked, then translates two lines from lessons finished.

**The schedule** (`schedule.ts`). Each rune and word is an item (`rune:O`, `word:fus`) with a box from 0 to 8. Meeting it in a lesson puts it in box 0; the first correct answer on a day moves it up one box and sets the next review `GAPS[box]` days on (1, 3, 7, 14, 30, 60, 120, 240); a second correct answer the same day changes nothing. A miss puts it in box 1, due the next day; answering it right after a miss that day leaves it there. An item left in box 0 at the end of its day is due the next day. Known: correct on three separate days, the last at least seven days after the one before. Recalled: correct on two days. Days are the device's local dates.

**The screens.** `#/learn`: counts (runes and words met, words known, walls readable: every rune and word in the wall recalled), reviews due, the next lesson, every unit and lesson (none locked), the Latin-letters setting, and the method with its sources. `#/learn/<n>`: a rune lesson shows each rune, then its words, then practice; a text lesson shows each line in runes, then builds it up word by word (gloss beneath each word, a card for each new word, a grammar card where a ruling first applies), then the whole line with its English and credit; then practice; then every line of the lesson in runes alone, each word tappable for its meaning. `#/learn/review`: up to 20 due items, most overdue first. Each word and its gloss share one of six colours, chosen for at least 4.5:1 contrast in light and dark; position and an underline carry the same match, so nothing depends on colour alone. Latin letters under runes follow the setting: `fade` shows them until each of a word's runes has been recalled on two days (or reached box 3 in rune practice). Right and wrong answers are marked in words and by a solid or dashed border. Buttons carry `data-correct` and tiles `data-step` for the browser test.

## 13. The translator (`src/engine/translate.ts`; `src/ui/translate/`)

Why it is built this way, with sources and limits: `docs/decisions-log.md` item 27, which amends ruling 14.4.

**Dragon to English.** `readDragon(text, dict, names?)` runs each line through `latinLine`, so the words are read by `analyseToken` exactly as in the reader and the course. It returns the lines, a literal reading per line (glosses in order; `[word?]` for a word not explained; a name with its capital) and the words not explained. The screen shows each line with `LineView` (`latin="always"`), the word list with labels and explanations, and, when a line's words match a line of the game the course reads, that line's translation of record and credit.

**English to Dragon.** `buildTranslator(packs, dict)` makes an English index from the meanings of record of entries of kind `word` or `recorded_form`. Each sense is split on `|`, `/`, `,`, `;`, ` - ` and ` = `, with brackets and quotes removed, and English phrases of up to `MAX_PHRASE` (4) words are kept. A candidate's score is its label rank × 10 (game 0; guide and coined 1; guide website 2; later game and source untraced 3; recorded form 4) + sense index × 3 + alternative index × 0.5 − log(1 + its count in the game's dragon text). Names, variants and reserved words are never offered. The index is built once per dictionary (about 20 ms; 725 phrases with every pack). The screen caches it in a `WeakMap`.

`draftDragon(text, tr, { choices, names })` works in this order:

1. It cuts the English into tokens. Contractions are opened, "X's Y" is turned into "Y of X", and a word after a hyphen is lower-cased so that it is never taken as a name.
2. For each token, it tries a dictionary phrase of 4, 3, then 2 words first. A phrase that loses a word to `phrase()` (a leading "to" or "the") is skipped.
3. Otherwise the rulings decide, in the order of the code: articles, its, her, possessives, pronouns, of, not, no, will/shall, be, did, do/does, have/has/had, been, is/are/am, was/were, to, when, then question words.
4. Otherwise it uses a dictionary name, then a dictionary word with the English ending traced back by `englishLemmas`:
   - a plural marked on nouns (`pluralOf`);
   - a past given drey + verb, the -aan form after los, lost or kos (`aanOf`), or the plain verb after lost "have";
   - "its" as -i'i (`itsOf`).

   After "have", the plain verb is looked up before an exact match, so "have killed" gives lost krii, not lost kriaan.
5. Otherwise the token is a name (a capital inside a sentence, or the reader's choice) or a gap.
6. A last pass moves ni before los, lost and kos.

Each `DraftPiece` carries the following:

| Field | What it holds |
|---|---|
| `kind` | word, grammar, dropped, gap, name or sep |
| the English | as typed |
| the form | the dragon-language form, or null |
| the key | the dictionary word used |
| `alts` | the other words offered |
| `how` | how the piece was made, in plain words |
| `rule` | the ruling id |
| `at` | the index of its English token |

`at` does not move when a choice is made, so `choices` (token → word key) and `names` (token → keep as a name, or not) stay on their word. `text` writes gaps as `[word]`; `clean` leaves them out, and is what is drawn in runes, copied and read back. A choice of a word that is not offered for that piece is ignored.

**The screen.** `#/translate` has a direction switch, a text box (the text is in the address, so a link or the Back button brings it back) and example buttons. In English to Dragon it shows:
- the draft's label;
- the draft in runes, with Latin letters and the English under each word, gaps as dashed boxes;
- the Latin line, with "Copy the letters" and "Read it word by word" (which opens the draft in Dragon to English);
- a note on any gaps;
- the read-back;
- "How it was made", one row per piece, with its label and ruling, the offered words as pressed or unpressed buttons, "It is a name" on a gap, and a dictionary link.

The last text in each direction, and the choices for the current English text, are kept while the app is open.

**Tests.** `tests/translate.test.ts` covers the rulings as functions, 14 sentences with their drafts, gaps, names, choices and ni. For every word of a set of drafts it checks that `analyseToken` explains the word and that the read-back leaves nothing unexplained. `tests/smoke.mjs` drafts, chooses, names, reads back and reads a shout, at phone and desktop width.

## 14. Updates (`src/platform/update.ts`, `src/ui/settings/UpdateSection.tsx`; `../desktop/update.cjs`; `../android/.../Updater.java`)

Why, with safeguards, sources and limits: `docs/decisions-log.md` item 28.

**One interface, three back ends.** `getUpdater()` returns an `Updater` (`kind`, `check()`, `install()`, `subscribe(listener)`) or `null`, chosen in this order:

1. `window.ztdDesktop`, put there by `desktop/preload.cjs` (context isolation; IPC channels `update:check`, `update:install`, `update:progress`).
2. `window.ZtdAndroid` when it has `checkUpdate` and `installUpdate`; states arrive as `ztd-update` events on `window`, sent by `MainActivity` from `Updater.java`.
3. The service worker on the web: `registration.update()`; a worker installing or waiting counts as a new version, and installing it is a reload.

Every back end reports the same `UpdateState`: `idle`, `checking`, `current`, `available` (version, size, `how`, release page), `downloading`, `installing`, `done`, `error` (message, release page). `how` says what the second button will do: `installer` (Windows), `replace` (Mac, in place), `manual` (Mac, when it cannot replace itself), `android`, `page` (no file for this system), `reload` (web). `UpdateSection` shows the plan in words before the button that carries it out.

**The desktop program** (`update.cjs`, pure and unit-tested; `main.cjs`, the IPC handlers).

- `check()` fetches `releases/latest`. `readRelease()` takes the asset named `Zuu-Tinvaak-Dovah-<version><suffix>` only if it has a `sha256:` digest, a positive size and a download address under the repository's own releases. Rate limits (403 with no requests remaining, or 429), a missing release (404) and no connection each get their own message.
- `download()` streams the file to a temporary folder, hashes it as it goes, and deletes it if the size or hash differs.
- *Windows:* the installer runs detached with `--updated /S --force-run` (electron-builder's NSIS update switches: wait for the program to close, install silently, start it again); the program quits.
- *Mac:* `macBundle()` finds the `.app` from the executable path. `macCanReplace()` refuses `/Volumes/`, App Translocation and folders that cannot be written. If it can replace itself, `MAC_SCRIPT` is written to the temporary folder and run detached by `/bin/sh` with a log. The script:
  1. waits for the program's process to end;
  2. attaches the image without showing it;
  3. copies the app with `ditto` to `<target>.new`;
  4. renames the old app aside and the new one in, renaming back on failure;
  5. detaches the image, removes it and the old app, and opens the new app.

  Otherwise the image is saved to Downloads and opened.
- The handlers answer only frames whose address starts with the program's own origin. `install` acts only on the release the last `check` offered.

**The Android program** (`Updater.java`, on a background thread).

- It checks and picks the asset the same way, then downloads with a SHA-256 check.
- It reads the package with `PackageManager.getPackageArchiveInfo` and requires the same package name, a higher version code and the same signing certificates as the installed app.
- It needs "install unknown apps" for this app; without it, the settings screen for it opens.
- It commits a `PackageInstaller` session whose status comes back to a receiver registered with a signature-level permission (and not exported, on Android 13 and later). `STATUS_PENDING_USER_ACTION` opens Android's confirmation; a signing conflict gets a plain message.

**Tests.**

- `desktop/test/update.test.cjs` (`npm test` in `desktop/`, 12): versions, asset choice and refusals, messages, the download check, the Mac bundle path, the Windows switches, and the Mac script with stand-in `hdiutil`, `ditto` and `open` (success, waiting for the process, a failed copy and a failed attach keep the old app).
- `app/tests/update.test.ts` (6): `getUpdater()` choices and the state flow.
- `tests/smoke.mjs` presses the button on the web build.
- The workflow presses it in the desktop self-test (only `api.github.com` may be asked) and on the Android emulator. It also installs the Windows installer silently and updates over it, and runs the Mac script against the real disk image, checking the result with `codesign --verify --deep --strict`.
