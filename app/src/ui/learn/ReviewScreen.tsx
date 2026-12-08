// SPDX-License-Identifier: GPL-3.0-or-later
// Review: the runes and words that are due today, each asked one way, then two lines from lessons finished, read in runes.
// Recalling an item on a later day, after it has begun to fade, is what makes it last (spacing and retrieval practice).
import { useState } from 'preact/hooks';
import { lessonLines, reviewRound } from '../../engine/exercises';
import { addDays, dayOf, isDue } from '../../engine/schedule';
import { recordCourseAnswer, useApp } from '../../store';
import type { CourseProgress, Exercise, ItemId } from '../../types';
import { GlyphNotice } from '../common/bits';
import { routeHref } from '../shell/router';
import { ExerciseView, useCourse } from './shared';

/** At most this many items in one review; the rest wait for the next. */
export const REVIEW_SIZE = 20;

/** The items due today, the most overdue first, then the least well known. */
export function dueItems(progress: CourseProgress, now: Date): ItemId[] {
  return Object.entries(progress.items)
    .filter(([, s]) => isDue(s, now))
    .sort(([a, x], [b, y]) => (x.due < y.due ? -1 : x.due > y.due ? 1 : x.box - y.box || (a < b ? -1 : 1)))
    .map(([id]) => id);
}

/** The next day anything falls due, or null when nothing has been met. */
export function nextDue(progress: CourseProgress): string | null {
  let best: string | null = null;
  for (const s of Object.values(progress.items)) {
    const d = s.box === 0 ? addDays(dayOf(new Date(s.last)), 1) : s.due;
    if (d && (!best || d < best)) best = d;
  }
  return best;
}

export function ReviewScreen() {
  const course = useCourse();
  const { course: progress, setCourse } = useApp();
  const [round] = useState<Exercise[]>(() => {
    const now = new Date();
    const items = dueItems(progress, now).slice(0, REVIEW_SIZE);
    if (!items.length) return [];
    const lines = course.lessons.filter((l) => progress.done[l.id]).flatMap(lessonLines);
    return reviewRound(course, items, (i) => progress.items[i]?.reps ?? 0, lines, `${dayOf(now)}:review`);
  });
  const [at, setAt] = useState(0);
  const [tally, setTally] = useState({ right: 0, asked: 0 });

  const back = (
    <p>
      <a href={routeHref({ name: 'learn' })}>← The course</a>
    </p>
  );

  if (!round.length) {
    const next = nextDue(progress);
    return (
      <section>
        {back}
        <h1>Review</h1>
        <p>Nothing is due for review today.</p>
        {next ? <p class="muted">The next review is due on {next}.</p> : <p class="muted">Runes and words come up for review the day after their lesson.</p>}
      </section>
    );
  }

  const here = round[at];
  if (!here) {
    return (
      <section>
        {back}
        <h1>Review done</h1>
        <p>
          {tally.right} of {tally.asked} right.
        </p>
        <p class="muted">
          Each item answered right comes back after a longer gap; each missed comes back tomorrow. An item counts as known once it has been
          recalled on three separate days, the last at least a week after the one before.
        </p>
        <p class="row">
          <a class="button primary" href={routeHref({ name: 'learn' })}>
            The course
          </a>
        </p>
      </section>
    );
  }

  return (
    <section>
      {back}
      <h1>Review</h1>
      <GlyphNotice />
      <p class="muted" aria-live="polite">
        Question {at + 1} of {round.length}
      </p>
      <progress class="bar" max={round.length} value={at} />
      <ExerciseView
        key={at}
        ex={here}
        course={course}
        onAnswer={(ok) => {
          if ('item' in here) setCourse(recordCourseAnswer(progress, here.item, ok, new Date()));
          setTally((t) => ({ right: t.right + (ok ? 1 : 0), asked: t.asked + 1 }));
        }}
        onNext={() => setAt(at + 1)}
      />
    </section>
  );
}
