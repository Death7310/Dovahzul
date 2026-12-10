// SPDX-License-Identifier: GPL-3.0-or-later
// The translator (ARCHITECTURE.md section 13; docs/decisions-log.md item 27).
// Dragon to English: any text, word by word, by the analyser. English to Dragon: a draft by rule from the dictionary
// and the owner's grammar rulings, labelled as a draft, explained piece by piece, and read back; it never makes a word.
import { useMemo, useState } from 'preact/hooks';
import { latinToRunes } from '../../engine';
import { wordsOf } from '../../engine/course';
import type { DraftPiece, Translator } from '../../engine/translate';
import { buildTranslator, draftDragon, readDragon } from '../../engine/translate';
import { RuneText } from '../../glyphs';
import { useApp } from '../../store';
import type { CourseLine, CourseText, CourseWord, Dictionary, LoadedPacks, WordKey } from '../../types';
import { GlyphNotice, LabelBadge } from '../common/bits';
import { courseFor, LineView } from '../learn/shared';
import { navigate, routeHref } from '../shell/router';

type From = 'english' | 'dragon';

/* ---------- built once per dictionary ---------- */

const translators = new WeakMap<Dictionary, Translator>();
function translatorFor(packs: LoadedPacks, dict: Dictionary): Translator {
  let t = translators.get(dict);
  if (!t) {
    t = buildTranslator(packs, dict);
    translators.set(dict, t);
  }
  return t;
}

/** The game's lines that the course reads, by their words in Latin letters: to say when a typed line is the game's own. */
const gameLines = new WeakMap<Dictionary, Map<string, { text: CourseText; line: CourseLine }>>();
const lineKey = (line: CourseLine) => wordsOf(line).map((w) => w.latin).join(' ');
function gameLinesFor(packs: LoadedPacks, dict: Dictionary) {
  let m = gameLines.get(dict);
  if (!m) {
    m = new Map();
    for (const text of courseFor(packs, dict).texts.values()) for (const line of text.lines) if (!m.has(lineKey(line))) m.set(lineKey(line), { text, line });
    gameLines.set(dict, m);
  }
  return m;
}

/* ---------- kept while the app is open ---------- */

/** The last text typed in each direction, so that switching direction and back keeps both. */
const lastText: Record<From, string> = { english: '', dragon: '' };
/** The reader's choices for one English text; dropped when the text changes. */
let kept: { text: string; choices: Map<number, WordKey>; names: Map<number, boolean> } = { text: '', choices: new Map(), names: new Map() };

const EXAMPLES: Record<From, string[]> = {
  english: ['I am the Dragonborn.', 'Where are you?', 'The dragon will fly to the mountain.', 'We did not fight.'],
  dragon: ['Fus Ro Dah', 'Yol Toor Shul', "Zu'u los Dovahkiin"],
};

export function TranslateScreen({ from, q }: { from: From; q: string }) {
  const { settings } = useApp();
  lastText[from] = q;
  const set = (next: { from?: From; q?: string }) => {
    const f = next.from ?? from;
    navigate({ name: 'translate', from: f, q: next.q ?? (f === from ? q : lastText[f]) }, true);
  };

  return (
    <section class="translate">
      <h1>Translator</h1>
      {!settings.showGame || !settings.showProject ? (
        <p class="note">
          {!settings.showGame ? "The game's own content is switched off: only this project's words can be used." : "This project's additions are switched off: coined words are not used."}{' '}
          <a href={routeHref({ name: 'settings' })}>Settings</a>
        </p>
      ) : null}
      <div class="segmented" role="group" aria-label="Direction">
        <button type="button" aria-pressed={from === 'english'} onClick={() => set({ from: 'english' })}>
          English → Dragon
        </button>
        <button type="button" aria-pressed={from === 'dragon'} onClick={() => set({ from: 'dragon' })}>
          Dragon → English
        </button>
      </div>
      <p class="muted small">
        {from === 'english'
          ? "A draft by rule from the dictionary and the owner's grammar rulings. It never makes up a word: an English word with no dictionary word is shown as a gap."
          : 'Any dragon-language text in Latin letters, read word by word by the same analyser as the Read section.'}
      </p>
      <label class="field">
        <span>{from === 'english' ? 'English' : 'Dragon language, in Latin letters'}</span>
        <textarea
          rows={3}
          maxLength={2000}
          value={q}
          autocapitalize={from === 'english' ? 'sentences' : 'off'}
          spellcheck={from === 'english'}
          onInput={(ev) => set({ q: (ev.currentTarget as HTMLTextAreaElement).value })}
        />
      </label>
      <p class="tr-examples">
        <span class="muted small">Try:</span>
        {EXAMPLES[from].map((s) => (
          <button key={s} type="button" class="chip" onClick={() => set({ q: s })}>
            {s}
          </button>
        ))}
      </p>
      <GlyphNotice />
      {q.trim() === '' ? null : from === 'english' ? <EnglishToDragon text={q} toDragon={(t) => set({ from: 'dragon', q: t })} /> : <DragonToEnglish text={q} />}
    </section>
  );
}

/* ---------- English to Dragon ---------- */

function EnglishToDragon({ text, toDragon }: { text: string; toDragon: (t: string) => void }) {
  const { packs, dict } = useApp();
  const tr = useMemo(() => translatorFor(packs, dict), [packs, dict]);
  const [mine, setMine] = useState(kept);
  const own = mine.text === text ? mine : { text, choices: new Map<number, WordKey>(), names: new Map<number, boolean>() };
  const change = (patch: { choices?: Map<number, WordKey>; names?: Map<number, boolean> }) => {
    kept = { ...own, ...patch };
    setMine(kept);
  };
  const draft = useMemo(() => draftDragon(text, tr, { choices: own.choices, names: own.names }), [text, tr, own.choices, own.names]);
  const back = useMemo(() => readDragon(draft.clean, dict, draft.names), [draft, dict]);
  const [copied, setCopied] = useState<string | null>(null);
  const copy = () => {
    try {
      navigator.clipboard.writeText(draft.clean).then(
        () => setCopied('Copied.'),
        () => setCopied('Could not copy: select the letters instead.'),
      );
    } catch {
      setCopied('Could not copy: select the letters instead.');
    }
  };
  const shown = draft.pieces.filter((p) => p.kind !== 'sep');
  let n = -1;

  return (
    <>
      <p class="note note-warn tr-label">
        <strong>A draft by rule, not a line from the game.</strong> Made from the dictionary and the owner's grammar rulings, and checked for
        form, not for meaning: nobody has confirmed that it says what you meant.
      </p>
      <div class="cl-panel">
        <p class="cl-line tr-draft">
          {draft.pieces.map((p, i) => {
            if (p.kind === 'sep') return p.en.trim() ? <span key={i} class="cl-sep">{p.en}</span> : null;
            if (p.kind === 'gap') {
              return (
                <span key={i} class="cl-word tr-gap">
                  <span class="tr-gap-box" aria-hidden="true">
                    ?
                  </span>
                  <span class="cl-latin">no word</span>
                  <span class="cl-gloss">{p.en}</span>
                </span>
              );
            }
            if (p.out === null) return null;
            n += 1;
            return (
              <span key={i} class={`cl-word c${n % 6}${p.kind === 'name' ? ' tr-name' : ''}`}>
                <RuneText tokens={latinToRunes(p.out)} label={p.out} size="1.6em" />
                <span class="cl-latin" aria-hidden="true">
                  {p.out}
                </span>
                <span class="cl-gloss">{p.en || ruleGloss(p)}</span>
              </span>
            );
          })}
        </p>
        <p class="tr-latin mono" aria-live="polite">
          {draft.text}
        </p>
        <p class="row">
          <button type="button" onClick={copy} disabled={!draft.clean}>
            Copy the letters
          </button>
          <button type="button" onClick={() => toDragon(draft.clean)} disabled={!draft.clean}>
            Read it word by word
          </button>
        </p>
        {copied ? (
          <p class="muted small" role="status">
            {copied}
          </p>
        ) : null}
      </div>

      {draft.gaps.length ? (
        <p class="note">
          No dictionary word for {list(draft.gaps)}. The translator leaves a gap rather than make up a word (log item 27). Try another English
          word for the same idea, or{' '}
          <a href={routeHref({ name: 'dictionary', q: draft.gaps[0]!, label: null })}>search the dictionary</a>.
        </p>
      ) : null}

      <h2>Read back</h2>
      <p class="tr-back">{back.literal.join(' / ') || '—'}</p>
      <p class="muted small">
        The draft read word by word by the analyser, which knows nothing of the English: a check that each word is a dictionary word or one
        of the rulings' forms. It does not show that the sentence means what you typed.
      </p>

      <h2>How it was made</h2>
      <ol class="tr-how">
        {shown.map((p, i) => (
          <PieceRow key={i} p={p} dict={dict} onChoose={(k) => change({ choices: new Map(own.choices).set(p.at, k) })} onName={(v) => change({ names: new Map(own.names).set(p.at, v) })} />
        ))}
      </ol>
    </>
  );
}

function list(words: readonly string[]): string {
  const q = words.map((w) => `“${w}”`);
  return q.length < 3 ? q.join(' or ') : `${q.slice(0, -1).join(', ')} or ${q.at(-1)}`;
}

/** What a word added by a rule stands for, under it in the draft. */
function ruleGloss(p: DraftPiece): string {
  if (p.out === 'drey') return '(past)';
  return '(rule)';
}

function PieceRow({ p, dict, onChoose, onName }: { p: DraftPiece; dict: Dictionary; onChoose: (k: WordKey) => void; onName: (v: boolean) => void }) {
  const entry = p.key ? dict.byKey.get(p.key) : undefined;
  const offered = p.key ? [p.key, ...p.alts] : [];
  return (
    <li class={`tr-piece tr-${p.kind}`}>
      <p class="tr-piece-head">
        <span class="tr-en">{p.en ? `“${p.en}”` : 'added by a rule'}</span> →{' '}
        {p.out !== null ? <strong class="mono">{p.out}</strong> : <span class="muted">{p.kind === 'gap' ? 'no word (a gap)' : 'left out'}</span>}{' '}
        {entry ? <LabelBadge label={entry.label} /> : null} {p.rule ? <span class="badge">{p.rule.replace(/-/g, ' ')}</span> : null}
      </p>
      <p class="muted small">{p.how}</p>
      {offered.length > 1 ? (
        <div class="segmented tr-alts" role="group" aria-label={`Words for “${p.en || p.out}”`}>
          {offered.map((k) => {
            const e = dict.byKey.get(k);
            return (
              <button key={k} type="button" aria-pressed={k === p.key} onClick={() => onChoose(k)}>
                <span class="mono">{e?.display ?? k}</span>
              </button>
            );
          })}
        </div>
      ) : null}
      {p.kind === 'gap' && /[A-Za-z]/.test(p.en) ? (
        <p>
          <button type="button" class="small-button" onClick={() => onName(true)}>
            It is a name: keep it as written
          </button>
        </p>
      ) : null}
      {p.kind === 'name' && p.key === null ? (
        <p>
          <button type="button" class="small-button" onClick={() => onName(false)}>
            It is not a name
          </button>
        </p>
      ) : null}
      {entry ? (
        <p class="small">
          <a href={routeHref({ name: 'word', key: entry.key })}>{entry.display} in the dictionary</a>
        </p>
      ) : null}
    </li>
  );
}

/* ---------- Dragon to English ---------- */

function DragonToEnglish({ text }: { text: string }) {
  const { packs, dict } = useApp();
  const reading = useMemo(() => readDragon(text, dict), [text, dict]);
  const game = useMemo(() => gameLinesFor(packs, dict), [packs, dict]);
  const words = useMemo(() => {
    const seen = new Map<string, CourseWord>();
    for (const line of reading.lines) for (const w of wordsOf(line)) if (!seen.has(w.latin)) seen.set(w.latin, w);
    return [...seen.values()];
  }, [reading]);

  return (
    <>
      {reading.lines.map((line, i) => {
        const found = game.get(lineKey(line));
        return (
          <div key={i} class="cl-panel">
            <LineView line={line} latin="always" />
            <p class="cl-english">
              <span class="muted small">Word by word: </span>
              {reading.literal[i]}
            </p>
            {found ? (
              <p class="tr-game">
                <strong>This line is in the game</strong> ({found.text.kind === 'wall' ? <a href={routeHref({ name: 'text', id: found.text.id })}>{found.text.title}</a> : found.text.title}). Its
                translation: “{found.line.translation}” <span class="credit">{found.text.credit}</span>
              </p>
            ) : null}
          </div>
        );
      })}
      <p class="muted small">
        A literal reading: each word's first meaning, in order. It is not a smooth translation; the word order and the rulings are explained
        in the course and the dictionary.
      </p>
      {reading.unexplained.length ? (
        <p class="note note-warn">
          Not explained: {list(reading.unexplained)}. Not a word, form or name in the dictionary: perhaps misspelt, a name, or a fan word the
          dictionary does not include.
        </p>
      ) : null}

      <h2>The words</h2>
      <ul class="tr-words">
        {words.map((w) => {
          const e = w.analysis.entry;
          return (
            <li key={w.latin}>
              <p class="tr-piece-head">
                <strong class="mono">{w.latin}</strong> {e ? <LabelBadge label={e.label} /> : null} <span>{w.analysis.kind === 'unknown' ? 'not explained' : w.gloss}</span>
              </p>
              <p class="muted small">{w.analysis.explanation}</p>
              {e ? (
                <p class="small">
                  <a href={routeHref({ name: 'word', key: e.key })}>{e.display} in the dictionary</a>
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}
