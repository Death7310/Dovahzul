# Zu'u Tinvaak Dovah

*"I speak dragon."* An unofficial guide to the dragon language of *The Elder Scrolls V: Skyrim*. This repository is the project's research and design workspace.

**Unofficial fan project.** Not affiliated with, endorsed or sponsored by Bethesda Softworks, ZeniMax Media or Microsoft. The Elder Scrolls and Skyrim are trademarks of ZeniMax Media Inc. Dragon-language text from the games belongs to its owners and is quoted here for study and commentary.

This repository holds the research, the design and the app: a free, offline reader and reference for the dragon language of *The Elder Scrolls V: Skyrim*, to be extended under published rules.

## What is here

| Path | Contents |
|---|---|
| `app/` | The app: first release, a reader and reference. See `app/ARCHITECTURE.md` |
| `docs/design-proposal.md` | The design proposal |
| `research/01` to `15` | Research reports, each with a checked reference list in `research/refs/` |
| `research/data/` | Data extracted from the wiki snapshot; see its `README.md` |
| `research/sources/uesp/` | The wiki snapshot the data was built from; see `ATTRIBUTION.md` there |
| `research/sources/thuum/` | Thuum.org's Fifth Edition dictionary; see `ATTRIBUTION.md` there |
| `tools/` | Scripts that fetch, parse, check and analyse the data |
| `NOTICE.md`, `LICENSES/` | What terms cover what, and the licence texts |
| `docs/constitution.md`, `docs/decisions-log.md` | The rules about who decides, and every ruling made so far |

## Sources and licences

Text under `research/sources/uesp/`, and the data files under `research/data/` built from it, come from the Unofficial Elder Scrolls Pages (UESP), <https://en.uesp.net/>, and are used under the Creative Commons Attribution-ShareAlike 2.5 licence. Each page's title and revision is recorded in `research/sources/uesp/manifest.d/`. That licence covers what the wiki's editors wrote. It does not cover the game text the wiki quotes, in which this project claims no rights.

The dictionary under `research/sources/thuum/`, and `research/data/fifth-edition.json` built from it, are the work of Thuum.org and its contributors, used here for non-commercial purposes with credit. The basis for that use is set out in `research/sources/thuum/ATTRIBUTION.md`.

The project's own work is licensed as follows: program code under the GNU General Public License, version 3 or later; the project's writing, rulings and coined words under Creative Commons Attribution-NonCommercial-ShareAlike 4.0. `NOTICE.md` says which terms cover which files, and the licence texts are in `LICENSES/`.

## Status

Research is complete. The project owner rules on the design one decision at a time; `docs/decisions-log.md` records each ruling. The first release of the app is built (`app/`): the dictionary, the runes, the 64 word-wall inscriptions explained word by word, a course that teaches reading the runes and the game's own lines with spaced review (`docs/decisions-log.md` section 26), a translator that reads dragon-language text word by word and drafts English into it by rule without ever making up a word (section 27), and the settings, working with no connection. The runes are the project's own drawings, with each mark placed by measuring a picture of the rune table. Nothing here is legal advice.

To build the app: Node 22, then in `app/` run `npm ci` and `npm run build`; the result is in `app/dist/`. `npm test` and `npm run smoke` check it.

Programs for Windows, Mac and Android are built from the same app by `.github/workflows/programs.yml` on GitHub's own machines (`desktop/` for Windows and Mac, `android/` for Android). Each is tested there, and each new version is published on the repository's Releases page. From the version after 0.2.0, each program can update itself: Settings, Version and updates, Check for updates. It asks GitHub only when the button is pressed, checks the download against GitHub's checksum, and on Android also checks that the new version is signed with the same key (`docs/decisions-log.md` section 28).

The app is published at <https://death7310.github.io/Dovahzul/> by `.github/workflows/pages.yml`, which tests, builds and publishes it on every push to the default branch. It goes live once GitHub Pages is switched on for the repository (Settings, Pages, Source: GitHub Actions).

## Contact

Open an issue on this repository. Requests to remove material will be answered promptly.
