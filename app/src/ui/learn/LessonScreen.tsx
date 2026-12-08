// SPDX-License-Identifier: GPL-3.0-or-later
// One lesson. A rune lesson: meet each rune, then words made only of runes met so far, then practice.
// A text lesson, line by line as a conversation course does it: see the line in runes, then build it up word by word,
// each word with its gloss in its own colour and a card for every new word (and a grammar card where a ruling first
// applies), then the line whole with its English. Then mixed practice, then the lines again in runes alone.
import { useMemo, useState } from 'preact/hooks';
import { findLine, grammarOf, RUNE_ITEM, WORD_ITEM, wordsOf } from '../../engine/course';
import { lessonLines, lessonPractice } from '../../engine/exercises';
import { finishLesson, meetItems, recordCourseAnswer, useApp } from '../../store';
import type { CourseLesson, CourseLine, Exercise, GrammarRuling, WordKey } from '../../types';
import { GlyphNotice } from '../common/bits';
import { routeHref } from '../shell/router';
import { ExerciseView, GrammarCard, LineView, RuneCard, useCourse, WordCardView } from './shared';

type Stage =
  | { s: 'runes'; i: number }
  | { s: 'words'; i: number }
  | { s: 'line'; i: number; w: number }
  | { s: 'practice'; i: number }
  | { s: 'read' }
  | { s: 'done' };

/** Each question asked again later in the round after a miss, at most this many times. */
const AGAIN = 2;

function Practice({ lesson, onDone }: { lesson: CourseLesson; onDone: (right: number, asked: number) => void }) {
  const course = useCourse();
  const { course: progress, setCourse } = useApp();
  const [queue, setQueue] = useState<{ ex: Exercise; again: number }[]>(() =>
    lessonPractice(course, lesson, `${new Date().toDateString()}`).map((ex) => ({ ex, again: 0 })),
  );
  const [at, setAt] = useState(0);
  const [tally, setTally] = useState({ right: 0, asked: 0 });
  const here = queue[at];
  if (!here) {
    return (
      <p>
        <button type="button" class="primary" onClick={() => onDone(tally.right, tally.asked)}>
          Go on
        </button>
      </p>
    );
  }
  const answer = (ok: boolean) => {
    if ('item' in here.ex) setCourse(recordCourseAnswer(progress, here.ex.item, ok, new Date()));
    setTally((t) => ({ right: t.right + (ok ? 1 : 0), asked: t.asked + 1 }));
    if (!ok && here.again < AGAIN) {
      const next = [...queue];
      next.splice(Math.min(at + 3, next.length), 0, { ex: here.ex, again: here.again + 1 });
      setQueue(next);
    }
  };
  const next = () => {
    if (at + 1 >= queue.length) onDone(tally.right, tally.asked);
    else setAt(at + 1);
  };
  return (
    <div>
      <p class="muted" aria-live="polite">
        Question {at + 1} of {queue.length}
      </p>
      <progress class="bar" max={queue.length} value={at} />
      <ExerciseView key={at} ex={here.ex} course={course} onAnswer={answer} onNext={next} />
    </div>
  );
}

export function LessonScreen({ lessonId }: { lessonId: string }) {
  const course = useCourse();
  const { packs, course: progress, setCourse } = useApp();
  const lesson = course.lessons.find((l) => l.id === lessonId);
  const [stage, setStage] = useState<Stage>(() =>
    lesson?.kind === 'runes' ? { s: 'runes', i: 0 } : lesson?.readings.some((r) => !r.review) ? { s: 'line', i: 0, w: -1 } : { s: 'practice', i: 0 },
  );
  const [score, setScore] = useState<{ right: number; asked: number } | null>(null);
  const [english, setEnglish] = useState<Set<string>>(new Set());

  const lines = useMemo(() => {
    if (!lesson) return [] as { id: string; line: CourseLine; review: boolean; title: string; credit: string }[];
    return lesson.readings.flatMap((r) =>
      r.lines.map((i) => {
        const f = findLine(course, `${r.text}:${i}`)!;
        return { id: f.line.id, line: f.line, review: r.review, title: f.text.title, credit: f.text.credit };
      }),
    );
  }, [course, lesson]);
  const teach = lines.filter((l) => !l.review);

  if (!lesson) {
    return (
      <section>
        <h1>Lesson not found</h1>
        <p>
          <a href={routeHref({ name: 'learn' })}>Back to the course</a>
        </p>
      </section>
    );
  }

  const met = (keys: WordKey[], runes = lesson.newRunes) =>
    setCourse(meetItems(progress, [...runes.map(RUNE_ITEM), ...keys.map(WORD_ITEM)], new Date()));
  /** Into practice: every item of the lesson is met by now, whichever way the learner came. */
  const toPractice = () => {
    met(lesson.newWords);
    setStage({ s: 'practice', i: 0 });
  };
  const finish = () => {
    setCourse(finishLesson(progress, lesson.id, new Date()));
    setStage({ s: 'done' });
  };
  const newWords = new Set(lesson.newWords);
  // Each grammar card is shown at the first word of the lesson that brings its ruling in.
  const grammarFirst = new Map<string, GrammarRuling[]>();
  {
    const left = new Set(lesson.grammar);
    for (const l of teach)
      for (const w of wordsOf(l.line))
        for (const id of grammarOf(w, packs)) {
          if (!left.delete(id)) continue;
          const r = packs.project.grammar.find((g) => g.id === id);
          const at = `${l.id}/${w.latin}`;
          if (r) grammarFirst.set(at, [...(grammarFirst.get(at) ?? []), r]);
        }
  }

  const header = (
    <>
      <p>
        <a href={routeHref({ name: 'learn' })}>← The course</a>
      </p>
      <h1>
        <span class="muted small">Lesson {lesson.number} · </span>
        {lesson.title}
      </h1>
      <GlyphNotice />
    </>
  );

  /* ---------- rune lessons: meet the runes, then the words ---------- */
  if (stage.s === 'runes') {
    const r = lesson.newRunes[stage.i]!;
    return (
      <section>
        {header}
        <p class="muted">
          Rune {stage.i + 1} of {lesson.newRunes.length}. Each rune stands for one sound; nine of them stand for two letters.
        </p>
        <RuneCard rune={r} />
        <p class="row">
          <button
            type="button"
            class="primary"
            onClick={() => {
              if (stage.i + 1 < lesson.newRunes.length) setStage({ s: 'runes', i: stage.i + 1 });
              else {
                if (lesson.newWords.length) {
                  met([]);
                  setStage({ s: 'words', i: 0 });
                } else toPractice();
              }
            }}
          >
            Next
          </button>
        </p>
      </section>
    );
  }
  if (stage.s === 'words') {
    const key = lesson.newWords[stage.i]!;
    const card = course.words.get(key)!;
    return (
      <section>
        {header}
        <p class="muted">
          Words you can read with the runes so far ({stage.i + 1} of {lesson.newWords.length}). Sound each one out rune by rune.
        </p>
        <WordCardView card={card} isNew />
        <p class="row">
          <button
            type="button"
            class="primary"
            onClick={() => {
              if (stage.i + 1 < lesson.newWords.length) setStage({ s: 'words', i: stage.i + 1 });
              else toPractice();
            }}
          >
            Next
          </button>
        </p>
      </section>
    );
  }

  /* ---------- text lessons: each line, built up word by word ---------- */
  if (stage.s === 'line') {
    const item = teach[stage.i]!;
    const words = wordsOf(item.line);
    const w = stage.w;
    const word = w >= 0 ? words[w] : undefined;
    const goOn = () => {
      if (w + 1 < words.length) {
        const nextWord = words[w + 1]!;
        const fresh = nextWord.keys.filter((k) => newWords.has(k));
        if (fresh.length) met(fresh, []);
        setStage({ s: 'line', i: stage.i, w: w + 1 });
      } else if (w + 1 === words.length) setStage({ s: 'line', i: stage.i, w: words.length });
      else if (stage.i + 1 < teach.length) setStage({ s: 'line', i: stage.i + 1, w: -1 });
      else toPractice();
    };
    const whole = w >= words.length;
    return (
      <section>
        {header}
        <p class="muted">
          Line {stage.i + 1} of {teach.length} · {item.title}
        </p>
        <div class="cl-panel">
          <LineView line={item.line} upTo={whole ? -1 : Math.max(w + 1, 0)} current={whole ? -1 : w} big />
          {whole ? (
            <>
              <p class="translation cl-english">{item.line.translation}</p>
              <p class="credit">{item.credit}</p>
            </>
          ) : null}
        </div>
        {w < 0 ? <p>Here is the line in runes. Next, it is built up one word at a time, each word with its meaning beneath it.</p> : null}
        {word ? (
          <div>
            {word.keys.length ? (
              word.keys.map((k) => {
                const card = course.words.get(k);
                return card ? <WordCardView key={k} card={card} isNew={newWords.has(k) && lesson.newWords.includes(k)} word={word} /> : null;
              })
            ) : (
              <p class="note">
                <span class="mono">{word.latin}</span>: {word.analysis.explanation}
              </p>
            )}
            {(grammarFirst.get(`${item.id}/${word.latin}`) ?? []).map((g) => (
              <GrammarCard key={g.id} ruling={g} />
            ))}
          </div>
        ) : null}
        {whole ? <p class="muted">The gloss under each word is word by word; the English above is how the source puts the whole line.</p> : null}
        <p class="row">
          <button type="button" class="primary" onClick={goOn}>
            {w < 0 ? 'Build it up' : w + 1 < words.length ? 'Next word' : whole ? (stage.i + 1 < teach.length ? 'Next line' : 'Practise') : 'The whole line'}
          </button>
        </p>
      </section>
    );
  }

  if (stage.s === 'practice') {
    return (
      <section>
        {header}
        <h2>Practice</h2>
        <p class="muted">Each answer is checked at once. A question missed comes back a little later.</p>
        <Practice
          lesson={lesson}
          onDone={(right, asked) => {
            setScore({ right, asked });
            if (lessonLines(lesson).length) setStage({ s: 'read' });
            else finish();
          }}
        />
      </section>
    );
  }

  if (stage.s === 'read') {
    return (
      <section>
        {header}
        <h2>Read it in runes</h2>
        <p class="muted">The lines of this lesson in runes alone. Read each one, then check it. Tap a word only if you need its meaning.</p>
        {lines.map((l) => (
          <div class="cl-panel" key={l.id}>
            <p class="muted small">
              {l.title}
              {l.review ? ' · reading practice: no new words' : ''}
            </p>
            <LineView line={l.line} glosses={false} latin={false} big />
            {english.has(l.id) ? (
              <p class="translation cl-english">{l.line.translation}</p>
            ) : (
              <button type="button" onClick={() => setEnglish(new Set(english).add(l.id))}>
                Show the English
              </button>
            )}
          </div>
        ))}
        <p class="row">
          <button type="button" class="primary" onClick={finish}>
            Finish the lesson
          </button>
        </p>
      </section>
    );
  }

  // Done.
  const next = course.lessons[lesson.number];
  return (
    <section>
      {header}
      <h2>Lesson finished</h2>
      <p>
        {lesson.newRunes.length ? `${lesson.newRunes.length} runes, ` : ''}
        {lesson.newWords.length} new words
        {score && score.asked ? `; ${score.right} of ${score.asked} answers right first time or on a second try` : ''}.
      </p>
      <p class="muted">
        Each new {lesson.newRunes.length ? 'rune and ' : ''}word comes back for review tomorrow, then after longer and longer gaps. Recalling it a day or
        more later is what makes it last.
      </p>
      <p class="row">
        {next ? (
          <a class="button primary" href={routeHref({ name: 'lesson', id: next.id })}>
            Next: lesson {next.number}
          </a>
        ) : null}
        <a class="button" href={routeHref({ name: 'learn' })}>
          The course
        </a>
      </p>
    </section>
  );
}
