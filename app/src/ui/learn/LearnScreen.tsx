// SPDX-License-Identifier: GPL-3.0-or-later
// The course: where the learner is, what is due, the next lesson, every unit and lesson, and how the course teaches.
import { addDays, dayOf, isDue, isKnown, isRecalled } from '../../engine/schedule';
import { RUNE_ITEM, WORD_ITEM, wordsOf } from '../../engine/course';
import { useApp } from '../../store';
import type { Course, CourseProgress, LatinHelp } from '../../types';
import { routeHref } from '../shell/router';
import { useCourse } from './shared';
import { nextDue } from './ReviewScreen';

/** The word walls every one of whose taught words (and every rune) the learner has recalled on two separate days. */
export function wallsRead(course: Course, progress: CourseProgress): number {
  const recalled = (id: string) => isRecalled(progress.items[id]);
  let n = 0;
  for (const t of course.texts.values()) {
    if (t.kind !== 'wall') continue;
    let ok = true;
    for (const l of t.lines) {
      for (const w of wordsOf(l)) {
        if (!w.keys.every((k) => recalled(WORD_ITEM(k)))) ok = false;
        for (const r of w.runes) if (r.t === 'rune' && !recalled(RUNE_ITEM(r.rune))) ok = false;
        if (!ok) break;
      }
      if (!ok) break;
    }
    if (ok && t.lines.length) n += 1;
  }
  return n;
}

const LATIN: { id: LatinHelp; label: string; text: string }[] = [
  { id: 'fade', label: 'Until known', text: 'Letters show under a word until each of its runes has been recalled on two days.' },
  { id: 'always', label: 'Always', text: 'Letters always show under the runes.' },
  { id: 'never', label: 'Never', text: 'Runes only, from the start.' },
];

export function LearnScreen() {
  const course = useCourse();
  const { course: progress, setCourse } = useApp();
  const now = new Date();
  const items = Object.entries(progress.items);
  const words = items.filter(([id]) => id.startsWith('word:'));
  const runes = items.filter(([id]) => id.startsWith('rune:'));
  const due = items.filter(([, s]) => isDue(s, now)).length;
  const week = addDays(dayOf(now), -7);
  const answers = Object.entries(progress.days).reduce((n, [d, c]) => (d > week ? n + c : n), 0);
  const next = course.lessons.find((l) => !progress.done[l.id]);
  const started = Object.keys(progress.done).length > 0;
  const walls = wallsRead(course, progress);
  const nextReview = nextDue(progress);

  return (
    <section>
      <h1>Learn</h1>
      <p>
        A course in reading the dragon language. First the 34 runes, then real lines from the game (shouts, what dragons say, and the word
        walls), each built up word by word with its meaning beneath it, then read again in runes alone.
      </p>
      {!course.hasTexts ? (
        <p class="note note-warn">
          The game's texts are switched off or not installed, so the course is the rune lessons only.{' '}
          <a href={routeHref({ name: 'settings' })}>Settings</a>
        </p>
      ) : null}

      <div class="learn-stats">
        <p>
          <strong>{runes.length}</strong>
          <span>of 34 runes met</span>
        </p>
        <p>
          <strong>{words.length}</strong>
          <span>of {course.totals.words} words met</span>
        </p>
        <p>
          <strong>{words.filter(([, s]) => isKnown(s)).length}</strong>
          <span>words known</span>
        </p>
        {course.hasTexts ? (
          <p>
            <strong>{walls}</strong>
            <span>of {course.totals.walls} word walls you can read</span>
          </p>
        ) : null}
      </div>
      <p class="muted small">
        {answers} answers in the last seven days. A word counts as known once recalled on three separate days, the last a week or more after the one
        before; a wall counts as readable once every rune and word in it has been recalled on two days. Progress is kept on this device and goes into
        backups.
      </p>

      <div class="learn-next">
        {due ? (
          <a class="button primary" href={routeHref({ name: 'review' })}>
            Review {due} due {due === 1 ? 'item' : 'items'}
          </a>
        ) : null}
        {next ? (
          <a class={`button${due ? '' : ' primary'}`} href={routeHref({ name: 'lesson', id: next.id })}>
            {started ? 'Continue' : 'Start'}: lesson {next.number}, {next.title}
          </a>
        ) : (
          <p>Every lesson is finished. Keep up the reviews, and read the walls in the Read section.</p>
        )}
      </div>
      {!due && nextReview ? <p class="muted small">Nothing due today. Next review: {nextReview}.</p> : null}
      {due ? <p class="muted small">Do the reviews first: recalling what is due before it fades does more than a new lesson.</p> : null}

      <h2>Letters under the runes</h2>
      <div class="segmented" role="group" aria-label="Letters under the runes">
        {LATIN.map((o) => (
          <button key={o.id} type="button" aria-pressed={progress.latin === o.id} onClick={() => setCourse({ ...progress, latin: o.id, updated: new Date().toISOString() })}>
            {o.label}
          </button>
        ))}
      </div>
      <p class="muted small">{LATIN.find((o) => o.id === progress.latin)?.text}</p>

      <h2>Lessons</h2>
      {course.units.map((u) => {
        const lessons = course.lessons.slice(u.first - 1, u.last);
        const doneHere = lessons.filter((l) => progress.done[l.id]).length;
        const current = next ? next.number >= u.first && next.number <= u.last : false;
        return (
          <details key={u.number} class="unit" open={current}>
            <summary>
              <strong>
                Unit {u.number}: {u.title}
              </strong>{' '}
              <span class="muted small">
                {doneHere} of {lessons.length} done
                {u.wallsReadable ? ` · by its end, ${u.wallsReadable} of ${course.totals.walls} walls use only words taught` : ''}
              </span>
            </summary>
            <ol class="lesson-list" start={u.first}>
              {lessons.map((l) => (
                <li key={l.id} class={progress.done[l.id] ? 'is-done' : next?.id === l.id ? 'is-next' : ''}>
                  <a href={routeHref({ name: 'lesson', id: l.id })}>{l.title}</a>{' '}
                  <span class="muted small">
                    {l.newRunes.length ? `${l.newRunes.length} runes, ` : ''}
                    {l.newWords.length} words
                    {progress.done[l.id] ? ' · done' : next?.id === l.id ? ' · next' : ''}
                  </span>
                </li>
              ))}
            </ol>
          </details>
        );
      })}

      <details class="box method">
        <summary>
          <strong>How this course teaches, and why</strong>
        </summary>
        <p>
          The layout follows conversation courses such as Mango's: a real line, built up one word at a time, each word and its meaning in the same
          colour, then the whole line with its translation. Mango's own evidence is one study it commissioned and that was not peer reviewed, so the
          course keeps only the parts that independent research supports, listed here.
        </p>
        <ul>
          <li>
            <strong>The runes first, as a code.</strong> Adults learning a new script read better and generalise further when taught the letter-sound
            code explicitly than when they learn whole words (Taylor, Davis &amp; Rastle 2017; Rastle et al. 2021). Unit 1 teaches the runes five at a
            time, with words made only of runes already met.
          </li>
          <li>
            <strong>Retrieval, with the answer shown after a miss.</strong> Recalling an answer teaches more than reading it again (Karpicke &amp;
            Roediger 2008; Dunlosky et al. 2013). Showing the right answer after an error is what makes the test teach (Pashler et al. 2005); a missed
            question comes back later in the lesson.
          </li>
          <li>
            <strong>Spaced over days, relearned to a criterion.</strong> Practice spread over days beats the same practice in one sitting (Kim &amp;
            Webb 2022). Recalling an item correctly on several separate days is what makes it last (Rawson, Dunlosky &amp; Sciartelli 2013; Rawson
            &amp; Dunlosky 2011). Gaps grow after each success; no particular formula for them has been shown to be better than another, so the
            schedule here is a plain one.
          </li>
          <li>
            <strong>Lookalike runes side by side.</strong> Mixing similar items helps learners tell them apart (Brunmair &amp; Richter 2019), so wrong
            choices are runes that look most like the right one.
          </li>
          <li>
            <strong>Both directions.</strong> Building a word from rune tiles trains producing it, not only recognising it (Webb 2009).
          </li>
          <li>
            <strong>Glosses and translation in English.</strong> Reading with first-language glosses teaches more words than reading without
            (Yanagisawa, Webb &amp; Uchihara 2020), and translation is effective study (Laufer &amp; Girsai 2008).
          </li>
          <li>
            <strong>Grammar explained where it first appears.</strong> Explicit teaching of grammar beats implicit exposure on average (Spada &amp;
            Tomita 2010). The cards show the owner's rulings, labelled as such.
          </li>
          <li>
            <strong>Help that fades.</strong> Support should be withdrawn as competence grows (van de Pol, Volman &amp; Beishuizen 2010): Latin letters
            drop away rune by rune, and every lesson ends with its lines in runes alone.
          </li>
          <li>
            <strong>Common words first, and reading for fluency.</strong> Lessons are ordered so that frequent words come early and a wall once begun is
            finished; each lesson rereads lines with no new words (Nation 2007). How much of a text must be known to read it is less settled than
            once thought (Hu &amp; Nation 2000; Schmitt, Jiang &amp; Grabe 2011; Webb, Pellicer-Sánchez &amp; Wang 2025).
          </li>
        </ul>
        <p class="muted small">
          Limits: the course has not yet been tried with learners; there is no audio; the game's corpus is small, so some words are met only once or
          twice in real lines. Details and the full reasoning are in the project's decisions log.
        </p>
        <h3>Sources</h3>
        <ul class="sources small">
          <li>Brunmair, M.; Richter, T. (2019). Similarity matters: A meta-analysis of interleaved learning and its moderators. Psychological Bulletin. doi:10.1037/bul0000209</li>
          <li>Dunlosky, J.; Rawson, K. A.; Marsh, E. J.; Nathan, M. J.; Willingham, D. T. (2013). Improving students' learning with effective learning techniques. Psychological Science in the Public Interest. doi:10.1177/1529100612453266</li>
          <li>Hu, M. H.; Nation, P. (2000). Unknown vocabulary density and reading comprehension. Reading in a Foreign Language 13(1), 403-430.</li>
          <li>Karpicke, J. D.; Roediger, H. L. (2008). The critical importance of retrieval for learning. Science. doi:10.1126/science.1152408</li>
          <li>Kim, S. K.; Webb, S. (2022). The effects of spaced practice on second language learning: A meta-analysis. Language Learning. doi:10.1111/lang.12479</li>
          <li>Laufer, B.; Girsai, N. (2008). Form-focused instruction in second language vocabulary learning: A case for contrastive analysis and translation. Applied Linguistics. doi:10.1093/applin/amn018</li>
          <li>Nation, P. (2007). The four strands. Innovation in Language Learning and Teaching. doi:10.2167/illt039.0</li>
          <li>Pashler, H.; Cepeda, N. J.; Wixted, J. T.; Rohrer, D. (2005). When does feedback facilitate learning of words? Journal of Experimental Psychology: Learning, Memory, and Cognition. doi:10.1037/0278-7393.31.1.3</li>
          <li>Rastle, K.; Lally, C.; Davis, M. H.; Taylor, J. S. H. (2021). The dramatic impact of explicit instruction on learning to read in a new writing system. Psychological Science. doi:10.1177/0956797620968790</li>
          <li>Rawson, K. A.; Dunlosky, J. (2011). Optimizing schedules of retrieval practice for durable and efficient learning. Journal of Experimental Psychology: General. doi:10.1037/a0023956</li>
          <li>Rawson, K. A.; Dunlosky, J.; Sciartelli, S. M. (2013). The power of successive relearning. Educational Psychology Review. doi:10.1007/s10648-013-9240-4</li>
          <li>Schmitt, N.; Jiang, X.; Grabe, W. (2011). The percentage of words known in a text and reading comprehension. The Modern Language Journal. doi:10.1111/j.1540-4781.2011.01146.x</li>
          <li>Spada, N.; Tomita, Y. (2010). Interactions between type of instruction and type of language feature: A meta-analysis. Language Learning. doi:10.1111/j.1467-9922.2010.00562.x</li>
          <li>Taylor, J. S. H.; Davis, M. H.; Rastle, K. (2017). Comparing and validating methods of reading instruction using behavioural and neural findings in an artificial orthography. Journal of Experimental Psychology: General. doi:10.1037/xge0000301</li>
          <li>van de Pol, J.; Volman, M.; Beishuizen, J. (2010). Scaffolding in teacher-student interaction: A decade of research. Educational Psychology Review. doi:10.1007/s10648-010-9127-6</li>
          <li>Webb, S. (2009). The effects of receptive and productive learning of word pairs on vocabulary knowledge. RELC Journal. doi:10.1177/0033688209343854</li>
          <li>Webb, S.; Pellicer-Sánchez, A.; Wang, A. (2025). Lexical coverage and reading comprehension revisited. Reading in a Foreign Language.</li>
          <li>Yanagisawa, A.; Webb, S.; Uchihara, T. (2020). How do different forms of glossing contribute to L2 vocabulary learning from reading? Studies in Second Language Acquisition. doi:10.1017/S0272263119000688</li>
        </ul>
      </details>
    </section>
  );
}
