// SPDX-License-Identifier: GPL-3.0-or-later
// About: the notice, each kind of material with its source, credit and terms (from the packs manifest), and the licences.
import { useApp } from '../../store';
import { NOTICE_TEXT } from '../shell/Shell';

export function AboutScreen() {
  const { packs } = useApp();
  return (
    <section>
      <h1>About</h1>
      <p>
        <strong>Zu'u Tinvaak Dovah</strong> ("I speak dragon") is a free, non-commercial guide to the dragon language of <cite>The Elder Scrolls V: Skyrim</cite>.
        It works without a connection and sends nothing anywhere.
      </p>
      <p class="note">{NOTICE_TEXT}</p>

      <h2>Where everything comes from</h2>
      <p>
        Each kind of material is kept in its own data file with its own terms. The pronunciations and word types are Thuum.org's; each meaning
        rests on the source shown beside it. The project's rulings decide which meaning is the meaning of record and what label each word
        carries.
      </p>
      {packs.manifest.packs.map((p) => (
        <section class="box" key={p.id}>
          <h3>{p.title}</h3>
          {!p.present ? <p class="muted">Not installed in this copy of the app.</p> : null}
          <p>
            <strong>Source:</strong> {p.source}
          </p>
          <p>
            <strong>Credit:</strong> {p.credit}
          </p>
          <p>
            <strong>Terms:</strong> {p.licence}. {p.terms}
          </p>
        </section>
      ))}

      <h2>This app</h2>
      <p>
        Program code: GNU General Public License, version 3 or later. The project's own writing, rulings and coined words: Creative Commons
        Attribution-NonCommercial-ShareAlike 4.0. The full texts are in the LICENSES folder of the project's repository.
      </p>
      <p>
        There is no sentence translator, no audio, and nothing taken from the game's files: no font, pictures or sounds. The runes are drawn
        by the app itself.
      </p>
      <p class="muted">
        App {__APP_VERSION__} · data {packs.manifest.version}. To ask for material to be removed, open an issue on the project's repository.
      </p>
    </section>
  );
}
