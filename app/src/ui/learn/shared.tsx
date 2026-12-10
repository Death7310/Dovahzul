// SPDX-License-Identifier: GPL-3.0-or-later
// Pieces shared by the course screens: the course itself, a line drawn word by word with its gloss beneath each word,
// the card of a word, and one question with its answer.
import { useMemo, useState } from 'preact/hooks';
import { buildCourse, findLine, wordsOf } from '../../engine/course';
import { runesToLatin } from '../../engine';
import { Rune, RuneText } from '../../glyphs';
import { useApp } from '../../store';
import type {
  Course,
  CourseLine,
  CourseProgress,
  CourseWord,
  CourseWordCard,
  Dictionary,
  Exercise,
  GrammarRuling,
  LoadedPacks,
  PracticeProgress,
  RuneId,
  RuneToken,
} from '../../types';
import { LABEL_NAMES } from '../../types';
import { soundHint } from '../common/bits';
import { routeHref } from '../shell/router';

/* ---------- the course, built once per dictionary ---------- */

const built = new WeakMap<Dictionary, Course>();
export function courseFor(packs: LoadedPacks, dict: Dictionary): Course {
  let c = built.get(dict);
  if (!c) {
    c = buildCourse(packs, dict);
    built.set(dict, c);
  }
  return c;
}

export function useCourse(): Course {
  const { packs, dict } = useApp();
  return useMemo(() => courseFor(packs, dict), [packs, dict]);
}

/* ---------- Latin letters under runes ---------- */

/** Is this rune known well enough to drop its Latin letters? Recalled on two days in the course, or box 3 in rune practice. */
export function runeKnown(r: RuneId, course: CourseProgress, practice: PracticeProgress): boolean {
  return (course.items[`rune:${r}`]?.goodDays.length ?? 0) >= 2 || (practice.runes[r]?.box ?? 0) >= 3;
}

/** Should the Latin letters be shown under these runes? */
export function useLatinFor(): (runes: readonly RuneToken[]) => boolean {
  const { course, progress } = useApp();
  return (runes) => {
    if (course.latin === 'always') return true;
    if (course.latin === 'never') return false;
    return runes.some((t) => t.t === 'rune' && !runeKnown(t.rune, course, progress));
  };
}

/* ---------- a line, word by word ---------- */

/**
 * A line drawn word by word: runes, then the Latin letters (when shown), then the gloss, each word in its own colour
 * so that a word and its gloss can be matched by colour as well as by place.
 * `upTo`: only the first n words are shown with their glosses (building the line up); -1 shows every gloss.
 * `glosses: false` hides every gloss (reading natively); a word can then be tapped to show its own.
 */
export function LineView({
  line,
  upTo = -1,
  glosses = true,
  latin = true,
  current = -1,
  big = false,
}: {
  line: CourseLine;
  upTo?: number;
  glosses?: boolean;
  /** Show the Latin letters: true when the learner still needs them, 'always' for every word, false never. */
  latin?: boolean | 'always';
  current?: number;
  big?: boolean;
}) {
  const latinFor = useLatinFor();
  const [peek, setPeek] = useState<Set<number>>(new Set());
  let n = -1;
  return (
    <p class={`cl-line${big ? ' cl-big' : ''}`}>
      {line.segments.map((s, i) => {
        if (s.t === 'sep') return s.text.trim() ? <span key={i} class="cl-sep">{s.text.trim()}</span> : null;
        n += 1;
        const idx = n;
        const shownGloss = glosses ? upTo < 0 || idx < upTo : peek.has(idx);
        const colour = `c${idx % 6}`;
        const content = (
          <>
            <RuneText tokens={s.runes} label={s.latin} size={big ? '2em' : '1.6em'} />
            {latin === 'always' || (latin && latinFor(s.runes)) ? <span class="cl-latin" aria-hidden="true">{s.latin}</span> : null}
            <span class={`cl-gloss${shownGloss ? '' : ' cl-hidden'}`}>{shownGloss ? s.gloss : '·'}</span>
          </>
        );
        const cls = `cl-word ${colour}${idx === current ? ' cl-current' : ''}`;
        if (glosses) return <span key={i} class={cls}>{content}</span>;
        return (
          <button
            key={i}
            type="button"
            class={cls}
            aria-label={`${s.latin}${shownGloss ? `: ${s.gloss}` : ', tap to see its meaning'}`}
            onClick={() => setPeek((p) => new Set(p).add(idx))}
          >
            {content}
          </button>
        );
      })}
    </p>
  );
}

/* ---------- a word ---------- */

export function WordCardView({ card, isNew, word }: { card: CourseWordCard; isNew: boolean; word?: CourseWord }) {
  const written = word && word.latin !== card.display.toLowerCase() ? word.latin : null;
  return (
    <div class={`wc${isNew ? ' wc-new' : ''}`}>
      <p class="wc-head">
        {isNew ? <span class="wc-tag">New word</span> : <span class="wc-tag wc-tag-old">Met before</span>}{' '}
        <span class={`badge badge-${card.label}`}>{LABEL_NAMES[card.label]}</span>
      </p>
      <p class="wc-runes">
        <RuneText tokens={card.runes} label={card.display.toLowerCase()} size="2.6em" />
      </p>
      <p class="wc-word">
        <strong>{card.display}</strong> <span class="wc-mean">{card.meaning}</span>
      </p>
      {card.said ? (
        <p class="muted">
          Said <span class="ipa">/{card.said}/</span>
        </p>
      ) : null}
      {written && word ? (
        <p class="muted">
          Here written <span class="mono">{word.latin}</span>: {word.analysis.explanation}
        </p>
      ) : null}
      <p class="muted small">
        <a href={routeHref({ name: 'word', key: card.key })}>Open {card.display} in the dictionary</a>
      </p>
    </div>
  );
}

export function GrammarCard({ ruling }: { ruling: GrammarRuling }) {
  return (
    <div class="grammar">
      <p class="wc-head">
        <span class="wc-tag">Grammar</span> <span class="muted small">{ruling.area.replace(/^G\d+\s*/, '')}</span>
      </p>
      <ul>
        {ruling.rules.map((r, i) => (
          <li key={i}>{r}</li>
        ))}
      </ul>
      {ruling.examples.length ? (
        <p class="muted small">
          {ruling.examples.slice(0, 3).map((e, i) => (
            <span key={i}>
              {i ? ' · ' : ''}
              <span class="mono">{e.text}</span> {e.meaning}
            </span>
          ))}
        </p>
      ) : null}
      <p class="credit">The owner's ruling of {ruling.decided} ({ruling.status}); the examples are the project's own.</p>
    </div>
  );
}

/** A rune with its letters and sound, for the rune lessons. */
export function RuneCard({ rune }: { rune: RuneId }) {
  const { packs } = useApp();
  const s = packs.project.runeSounds.find((x) => x.rune === rune);
  const hint = soundHint(s?.sound ?? null);
  return (
    <div class="wc wc-new">
      <p class="wc-head">
        <span class="wc-tag">New rune</span>
      </p>
      <p class="wc-runes">
        <Rune rune={rune} size="5em" />
      </p>
      <p class="wc-word">
        <strong class="mono big-letters">{rune.toLowerCase()}</strong>
      </p>
      {s?.sound ? (
        <p>
          Sound <span class="ipa">/{s.sound}/</span>
          {hint ? `, ${hint}` : ''}
          {s.unstressed ? (
            <>
              ; unstressed <span class="ipa">/{s.unstressed}/</span>
            </>
          ) : null}
        </p>
      ) : null}
      {s?.note ? <p class="muted">{s.note}</p> : null}
    </div>
  );
}

/* ---------- one question ---------- */

const PROMPT: Record<Exercise['kind'], string> = {
  'rune-name': 'Which letters does this rune stand for?',
  'rune-pick': 'Which rune is this?',
  decode: 'Read the runes. Which spelling is it?',
  meaning: 'What does this word mean?',
  form: 'Which word means this?',
  spell: 'Build the word in runes.',
  order: 'Put the words in order to say this.',
  translate: 'Read the line. What does it say?',
};

function sameTokens(a: readonly RuneToken[], b: readonly RuneToken[]): boolean {
  return a.length === b.length && a.every((x, i) => {
    const y = b[i]!;
    return x.t === y.t && (x.t !== 'rune' || (y.t === 'rune' && x.rune === y.rune));
  });
}

function Tile({ token }: { token: RuneToken }) {
  return token.t === 'rune' ? <Rune rune={token.rune} size="2em" /> : <span class="mono" aria-label="break">ʼ</span>;
}

/**
 * One question. Calls onAnswer once, with whether it was right; then shows the answer and a Next button,
 * which calls onNext. `help` is true where the learner asked for the letters before answering.
 */
export function ExerciseView({
  ex,
  course,
  onAnswer,
  onNext,
}: {
  ex: Exercise;
  course: Course;
  onAnswer: (correct: boolean) => void;
  onNext: () => void;
}) {
  const latinFor = useLatinFor();
  const [chosen, setChosen] = useState<string | null>(null);
  const [built, setBuilt] = useState<number[]>([]);
  const [helped, setHelped] = useState(false);
  const [result, setResult] = useState<boolean | null>(null);

  const decide = (ok: boolean, pick: string | null) => {
    if (result !== null) return;
    setChosen(pick);
    setResult(ok);
    onAnswer(ok);
  };

  const card = 'key' in ex ? course.words.get(ex.key) ?? null : null;
  const lineFound = ex.kind === 'order' || ex.kind === 'translate' ? findLine(course, ex.line) : null;
  const lineWords = lineFound ? wordsOf(lineFound.line) : [];

  let question: preact.ComponentChildren = null;
  let answerArea: preact.ComponentChildren = null;
  let rightAnswer: preact.ComponentChildren = null;

  const choiceButtons = (items: { id: string; body: preact.ComponentChildren; label: string }[], answer: string) => (
    <div class="choices">
      {items.map((c) => {
        const state = result === null ? '' : c.id === answer ? ' right' : c.id === chosen ? ' wrong' : '';
        return (
          <button key={c.id} type="button" class={`choice${state}`} aria-label={c.label} data-correct={c.id === answer ? '1' : undefined} onClick={() => decide(c.id === answer, c.id)}>
            {c.body}
            {state === ' right' ? <span class="sr"> (correct)</span> : state === ' wrong' ? <span class="sr"> (your answer)</span> : null}
          </button>
        );
      })}
    </div>
  );

  switch (ex.kind) {
    case 'rune-name':
      question = <Rune rune={ex.rune} size="5em" label="the rune to name" />;
      answerArea = choiceButtons(ex.choices.map((r) => ({ id: r, body: <span class="mono">{r.toLowerCase()}</span>, label: r.toLowerCase() })), ex.rune);
      rightAnswer = <span class="mono">{ex.rune.toLowerCase()}</span>;
      break;
    case 'rune-pick':
      question = <span class="mono big">{ex.rune.toLowerCase()}</span>;
      answerArea = choiceButtons(ex.choices.map((r) => ({ id: r, body: <Rune rune={r} size="2.4em" label={null} />, label: `rune ${r.toLowerCase()}` })), ex.rune);
      rightAnswer = <Rune rune={ex.rune} size="2em" />;
      break;
    case 'decode':
      question = card ? <RuneText tokens={card.runes} label="the word to read" size="3em" /> : null;
      answerArea = choiceButtons(ex.choices.map((c) => ({ id: c, body: <span class="mono">{c}</span>, label: c })), ex.answer);
      rightAnswer = <span class="mono">{ex.answer}</span>;
      break;
    case 'meaning':
      question = card ? (
        <>
          <RuneText tokens={card.runes} label={helped ? card.display : 'the word'} size="3em" />
          {helped || latinFor(card.runes) ? <span class="q-latin mono">{card.display.toLowerCase()}</span> : null}
        </>
      ) : null;
      answerArea = choiceButtons(ex.choices.map((c) => ({ id: c, body: <span>{c}</span>, label: c })), ex.answer);
      rightAnswer = card ? <span>{card.display}: {card.meaning}</span> : null;
      break;
    case 'form':
      question = card ? <span class="q-meaning">“{card.gloss}”</span> : null;
      answerArea = choiceButtons(
        ex.choices.map((k) => {
          const c = course.words.get(k)!;
          return { id: k, body: <RuneText tokens={c.runes} label={result === null ? 'a word in runes' : c.display} size="1.8em" />, label: result === null ? `choice ${ex.choices.indexOf(k) + 1}` : c.display };
        }),
        ex.key,
      );
      rightAnswer = card ? <span>{card.display}</span> : null;
      break;
    case 'spell': {
      question = card ? (
        <>
          <span class="q-meaning">“{card.gloss}”</span>
          {helped ? <span class="q-latin mono">{card.display.toLowerCase()}</span> : null}
        </>
      ) : null;
      const tokens = built.map((i) => ex.tiles[i]!);
      const ok = sameTokens(tokens, ex.answer);
      // Which tile is the right one at each step, for the end-to-end test (as data-correct marks a right choice).
      const step = new Map<number, number>();
      ex.answer.forEach((a, n) => {
        const i = ex.tiles.findIndex((t, j) => !step.has(j) && sameTokens([t], [a]));
        if (i >= 0) step.set(i, n);
      });
      answerArea = (
        <div>
          <p class="spell-built" aria-live="polite" aria-label={`built so far: ${runesToLatin(tokens) || 'nothing'}`}>
            {tokens.length ? tokens.map((t, i) => <Tile key={i} token={t} />) : <span class="muted">Tap the runes in order</span>}
          </p>
          <div class="tiles">
            {ex.tiles.map((t, i) => (
              <button key={i} type="button" class="tile" data-step={step.get(i)} disabled={built.includes(i) || result !== null} aria-label={t.t === 'rune' ? t.rune.toLowerCase() : 'break'} onClick={() => setBuilt([...built, i])}>
                <Tile token={t} />
              </button>
            ))}
          </div>
          {result === null ? (
            <p class="row">
              <button type="button" onClick={() => setBuilt(built.slice(0, -1))} disabled={!built.length}>
                Undo
              </button>
              {!helped ? (
                <button type="button" onClick={() => setHelped(true)}>
                  Show the letters
                </button>
              ) : null}
              <button type="button" class="primary" disabled={!built.length} onClick={() => decide(ok && !helped, runesToLatin(tokens))}>
                Check
              </button>
            </p>
          ) : null}
        </div>
      );
      rightAnswer = card ? (
        <>
          <RuneText tokens={card.runes} label={card.display} size="1.6em" /> {card.display}
        </>
      ) : null;
      break;
    }
    case 'order': {
      question = <span class="q-meaning">“{lineFound?.line.translation}”</span>;
      const picked = built.map((i) => lineWords[i]!);
      const ok = picked.length === lineWords.length && picked.every((w, i) => w.latin === lineWords[i]!.latin);
      answerArea = (
        <div>
          <p class="spell-built order-built" aria-live="polite" aria-label={`built so far: ${picked.map((w) => w.latin).join(' ') || 'nothing'}`}>
            {picked.length ? picked.map((w, i) => (
              <span key={i} class="order-word">
                <RuneText tokens={w.runes} label={w.latin} size="1.5em" />
              </span>
            )) : <span class="muted">Tap the words in order</span>}
          </p>
          <div class="tiles">
            {ex.order.map((wi) => {
              const w = lineWords[wi]!;
              return (
                <button key={wi} type="button" class="tile tile-word" data-step={wi} disabled={built.includes(wi) || result !== null} aria-label={w.latin} onClick={() => setBuilt([...built, wi])}>
                  <RuneText tokens={w.runes} label={w.latin} size="1.5em" />
                  {latinFor(w.runes) ? <span class="cl-latin">{w.latin}</span> : null}
                </button>
              );
            })}
          </div>
          {result === null ? (
            <p class="row">
              <button type="button" onClick={() => setBuilt(built.slice(0, -1))} disabled={!built.length}>
                Undo
              </button>
              <button type="button" class="primary" disabled={built.length !== lineWords.length} onClick={() => decide(ok, picked.map((w) => w.latin).join(' '))}>
                Check
              </button>
            </p>
          ) : null}
        </div>
      );
      rightAnswer = lineFound ? <LineView line={lineFound.line} /> : null;
      break;
    }
    case 'translate':
      question = lineFound ? <LineView line={lineFound.line} glosses={false} /> : null;
      answerArea = choiceButtons(ex.choices.map((c) => ({ id: c, body: <span class="choice-text">{c}</span>, label: c })), ex.answer);
      rightAnswer = lineFound ? <LineView line={lineFound.line} /> : null;
      break;
  }

  return (
    <div class="practice-card ex">
      <p class="ex-prompt">{PROMPT[ex.kind]}</p>
      <div class="practice-q">{question}</div>
      {answerArea}
      {result !== null ? (
        <div class={`ex-result ${result ? 'ex-right' : 'ex-wrong'}`} role="status">
          <p>
            <strong>{result ? 'Right.' : helped && ex.kind === 'spell' ? 'With the letters shown, this counts as one to practise again.' : 'Not quite.'}</strong>{' '}
            {result ? null : <>The answer: {rightAnswer}</>}
          </p>
          {result && (ex.kind === 'order' || ex.kind === 'translate') && lineFound ? <LineView line={lineFound.line} /> : null}
          <button type="button" class="primary" onClick={onNext} autoFocus>
            Next
          </button>
        </div>
      ) : null}
    </div>
  );
}
