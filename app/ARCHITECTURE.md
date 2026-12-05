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
| `public/packs/` | The packs (generated, not committed) |
| `src/types.ts` | Every shared type and constant |
| `src/engine/` | Pure functions, no DOM: word key, spelling units, runes, dictionary join, analysis, search |
| `src/glyphs/` | `Rune` and `RuneText`, drawn from the project's own skeletons in `glyphs.json` |
| `src/store/` | Settings, practice progress, backup and restore, storage persistence, pack loading, `useApp()` |
| `src/ui/` | One folder per part: `home`, `dictionary`, `read`, `runes`, `settings`, `about`, plus `shell` and `common` |
| `tests/` | Unit tests, and `smoke.mjs` for the browser |

## 3. The word key

One rule, in `src/engine/key.ts` and repeated in `scripts/build-packs.mjs`: NFC, lower case, curly apostrophes to `'`, trim, spaces to `-`, then drop everything but `a`–`z`, `'` and `-`. `"Thu'um"` → `thu'um`; `"Vo-"` → `vo-`. Every pack joins on it.

## 4. The packs

Each kind of material is in its own file with its own terms (NOTICE.md):

| File | Holds | Terms |
|---|---|---|
| `project.json` | Every entry with its label, kind and switch; variants; parts of recorded forms; the six coined words; the endings the analyser knows; spelling and apostrophe rules; grammar rulings (the project's own examples only); rune sounds; label notes | CC BY-NC-SA 4.0 |
| `thuum.json` | Per word: the Fifth Edition's definition, sources cited, word type and roles, pronunciation, doubts, and its commentary marked as commentary | Non-commercial, credit to Thuum.org |
| `wiki.json` | Per word: the wiki editors' wording and wiki-only senses; per inscription: the translation and whether the game itself gives it; page revisions; names the wiki reads in game text | CC BY-SA 2.5 |
| `game-texts.json` | The 64 distinct word-wall inscriptions exactly as recorded, in the wiki's rune-case. Dragon text only. Removable | No licence claimed |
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

`Rune` draws one rune as inline SVG from a skeleton of claw strokes and dots in a 100 × 100 box, in the current text colour, scaling with the font size, with its Latin letters as its accessible name. `RuneText` draws a run of rune tokens with one accessible name for the whole.

The skeletons in `src/glyphs/glyphs.json` are to be drawn by eye from a reference picture, never from a font or anyone's outline data. **They are not drawn yet** (`"ready": false`): the wiki's reference pictures could not be fetched, because its image server answers automated requests with a bot check. Until a reference is supplied, each rune shows as a dashed stand-in tile with its letters, every screen with runes says so, and practice stays closed.

## 7. Routes (hash routing, `src/ui/shell/router.ts`)

`#/` home · `#/dictionary?q=&label=` · `#/word/<key>` · `#/runes` · `#/runes/convert` · `#/runes/practice` · `#/read` · `#/read/<text id>` · `#/settings` · `#/about`. `src/App.tsx` maps each route to its screen.

## 8. The store

Settings and practice progress live in `localStorage` under `ztd.settings.v1` and `ztd.progress.v1`; nothing else is written to the device. Both switches are on by default. Practice moves a rune up one box (0–5) when answered right and back to box 0 when wrong; the next group of five runes opens when every rune so far is in box 2 or higher, commonest in inscriptions first (O N R K L, then AH D AA S U). A backup is a JSON file, `zuu-tinvaak-dovah-backup-YYYY-MM-DD.json`, holding the settings and progress; a damaged field is repaired to its default, and a newer format is refused in plain words. Settings show whether the browser has granted persistent storage and can ask for it.

## 9. Offline

The service worker precaches the app and all packs. After the first visit the app reloads and works with the network off (checked by `npm run smoke`). The base path is relative, so the app works from a sub-path and inside a wrapped program.
