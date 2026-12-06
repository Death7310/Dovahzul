// SPDX-License-Identifier: GPL-3.0-or-later
// One word: meaning of record with its credit, label, type, how it is said, senses, variants, parts, and credited commentary.
import { latinToRunes } from '../../engine';
import { RuneText } from '../../glyphs';
import { useApp } from '../../store';
import type { DictEntry, FormPart, OtherSense } from '../../types';
import { LABEL_NAMES } from '../../types';
import { LabelBadge, meaningCredit } from '../common/bits';
import { routeHref } from '../shell/router';

function WordLink({ k }: { k: string }) {
  const { dict } = useApp();
  const e = dict.byKey.get(k);
  return e ? <a href={routeHref({ name: 'word', key: k })}>{e.display}</a> : <span>{k}</span>;
}

function Senses({ list, credit }: { list: OtherSense[]; credit: string }) {
  if (list.length === 0) return null;
  return (
    <>
      {list.map((s, i) => (
        <li key={i}>
          <strong>{s.meaning}</strong> <span class="muted">({s.label}; {credit})</span>
        </li>
      ))}
    </>
  );
}

function Parts({ parts }: { parts: FormPart[] }) {
  const { dict } = useApp();
  return (
    <ol class="parts">
      {parts.map((p, i) => {
        const rule = p.ending ? dict.endings.find((r) => r.id === p.ending) : undefined;
        return (
          <li key={i}>
            {p.key ? <WordLink k={p.key} /> : <span class="mono">{p.text}</span>}
            {p.key && dict.byKey.get(p.key)?.meaning ? <span class="muted"> {dict.byKey.get(p.key)?.meaning}</span> : null}
            {rule ? <span class="muted"> ending {rule.standard}: {rule.meaning}</span> : null}
            {p.note ? <span class="muted"> ({p.note})</span> : null}
          </li>
        );
      })}
    </ol>
  );
}

export function WordScreen({ entryKey }: { entryKey: string }) {
  const { dict, packs } = useApp();
  const e: DictEntry | undefined = dict.byKey.get(entryKey);
  if (!e) {
    const hidden = packs.project.entries.some((p) => p.key === entryKey);
    return (
      <section>
        <h1>Word not found</h1>
        <p>{hidden ? 'This word is hidden by a switch in Settings.' : `There is no entry "${entryKey}" in the dictionary.`}</p>
        <p>
          <a href={routeHref({ name: 'dictionary', q: '', label: null })}>Back to the dictionary</a>
        </p>
      </section>
    );
  }
  const t = e.thuum;
  const w = e.wiki;
  const c = e.coined;
  const standard = e.kind === 'variant' && e.project.variantOf ? dict.byKey.get(e.project.variantOf) : undefined;
  const runes = latinToRunes(e.display.replace(/-$/, ''));
  const thuumSenses = t?.otherSenses ?? [];
  const wikiSenses = w?.otherSenses ?? [];
  const wikiDiffers = w?.wording && e.meaningFrom !== 'wiki' && w.wording.toLowerCase() !== (e.meaning ?? '').toLowerCase();

  return (
    <article class="word-page">
      <p>
        <a href={routeHref({ name: 'dictionary', q: '', label: null })}>← Dictionary</a>
      </p>
      <h1>{e.display}</h1>
      <p class="runes-big">
        <RuneText tokens={runes} label={e.display.toLowerCase()} size="2.2em" />
      </p>
      <p>
        <LabelBadge label={e.label} /> <span class="muted">{packs.project.labelNotes[e.label]}</span>
      </p>

      {standard ? (
        <section>
          <h2>Spelling variant</h2>
          <p>
            This is a recorded spelling of <WordLink k={standard.key} />, which is the standard spelling. It is not a separate word.
          </p>
          {e.project.variantBasis ? <p class="muted">{e.project.variantBasis}</p> : null}
        </section>
      ) : null}

      <section>
        <h2>Meaning</h2>
        {e.meaning ? <p class="meaning">{e.meaning}</p> : <p>{e.kind === 'reserved' ? 'Not recorded. This word comes from a later game; the project never gives it an invented meaning, and its spelling is not reused.' : 'No meaning is recorded.'}</p>}
        <p class="credit">{standard ? `From the entry for ${standard.display}. ` : ''}{meaningCredit(standard ?? e)}</p>
        {t?.misprintInCopy ? <p class="muted">The Fifth Edition copy prints "{t.misprintInCopy}" here, a known misprint.</p> : null}
        {e.project.laterGame ? <p class="muted">From {e.project.laterGame}.</p> : null}
        {e.project.singleSource ? <p class="muted">The meaning rests on a single source.</p> : null}
        {thuumSenses.length || wikiSenses.length ? (
          <>
            <h3>Further senses</h3>
            <ul>
              <Senses list={thuumSenses} credit="Thuum.org" />
              <Senses list={wikiSenses} credit="the wiki" />
            </ul>
          </>
        ) : null}
      </section>

      {e.wordClass || t?.typeAsPrinted ? (
        <section>
          <h2>Word type</h2>
          <p>
            {t?.typeAsPrinted ?? e.wordClass}
            {t && t.roles.length > 1 ? <span class="muted"> · may be used as: {t.roles.join(', ')}</span> : null}
          </p>
          {t ? <p class="credit">Word type from Thuum.org's Fifth Edition.</p> : <p class="credit">Word type set by this project.</p>}
        </section>
      ) : null}

      {t?.pronunciation || c ? (
        <section>
          <h2>How it is said</h2>
          {t?.pronunciation ? (
            <>
              <p>
                <span class="ipa">/{t.pronunciation.taught}/</span>
                {t.pronunciation.alsoAccepted.length ? (
                  <span class="muted"> · also accepted: {t.pronunciation.alsoAccepted.map((x) => `/${x}/`).join(', ')}</span>
                ) : null}
              </p>
              {t.pronunciation.heardInGame.length ? <p class="muted">Heard in the game: {t.pronunciation.heardInGame.join(', ')}</p> : null}
              {t.pronunciation.note ? <p class="muted">{t.pronunciation.note}</p> : null}
              <p class="credit">This project's reading convention, taken from Thuum.org's Fifth Edition. Written in the International Phonetic Alphabet; ˈ marks the stressed syllable.</p>
            </>
          ) : null}
          {c ? <p>{c.said}</p> : null}
        </section>
      ) : null}

      {e.project.dialectForms?.length ? (
        <section>
          <h2>Also written</h2>
          <p>
            {e.project.dialectForms.map((d, i) => (
              <span key={d}>
                {i ? ', ' : ''}
                <WordLink k={d} />
              </span>
            ))}
            : a dialect form of the same word. Both spellings are correct.
          </p>
        </section>
      ) : null}

      {e.variants.length ? (
        <section>
          <h2>Other spellings</h2>
          <p>
            Recorded variants, not separate words:{' '}
            {e.variants.map((v, i) => (
              <span key={v}>
                {i ? ', ' : ''}
                <WordLink k={v} />
              </span>
            ))}
          </p>
        </section>
      ) : null}

      {e.project.parts ? (
        <section>
          <h2>Parts</h2>
          <Parts parts={e.project.parts} />
        </section>
      ) : null}

      {e.forms.length ? (
        <section>
          <h2>Recorded forms</h2>
          <p>
            {e.forms.map((f, i) => (
              <span key={f}>
                {i ? ', ' : ''}
                <WordLink k={f} />
              </span>
            ))}
          </p>
        </section>
      ) : null}

      {c ? (
        <section class="box">
          <h2>Coined for this project</h2>
          <p>{c.use}</p>
          <p>
            Built from: {c.builtFrom.join('; ')}. Coined by {c.coinedBy} on {c.coined}; {c.status}.
          </p>
          {c.reasoning ? <blockquote>{c.reasoning}</blockquote> : null}
          {c.checksNote ? <p class="muted">{c.checksNote}</p> : null}
        </section>
      ) : null}

      {e.project.note || e.project.doubt || t?.doubt ? (
        <section>
          <h2>Notes</h2>
          {e.project.note ? <p>{e.project.note}</p> : null}
          {e.project.doubt ? <p>Doubt recorded: {e.project.doubt}</p> : null}
          {t?.doubt ? <p>Doubt about the Fifth Edition's entry: {t.doubt}</p> : null}
        </section>
      ) : null}

      {wikiDiffers ? (
        <section class="box">
          <h2>The wiki's wording</h2>
          <p>{w?.wording}</p>
          <p class="credit">The Unofficial Elder Scrolls Pages, "{w?.row}" (CC BY-SA 2.5).</p>
        </section>
      ) : null}

      {t?.commentary ? (
        <section class="box box-thuum">
          <h2>Thuum.org's commentary</h2>
          <p class="muted">Commentary, not the meaning of record.</p>
          {t.commentary.expandedDefinition ? <p>{t.commentary.expandedDefinition}</p> : null}
          {t.commentary.connotations ? (
            <p>
              <strong>Connotations:</strong> {t.commentary.connotations}
            </p>
          ) : null}
          {t.commentary.notes ? (
            <p>
              <strong>Notes:</strong> {t.commentary.notes}
            </p>
          ) : null}
          <p class="credit">From Thuum.org's Dragon Language Dictionary, Fifth Edition. Used for non-commercial purposes with credit.</p>
        </section>
      ) : null}

      {t && t.citations.length ? (
        <section>
          <h2>Sources cited</h2>
          <ul class="muted">
            {t.citations.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p class="credit">As cited by Thuum.org's Fifth Edition.</p>
        </section>
      ) : null}
      <p class="muted">Label: {LABEL_NAMES[e.label]}.</p>
    </article>
  );
}
