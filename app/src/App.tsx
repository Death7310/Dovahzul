// SPDX-License-Identifier: GPL-3.0-or-later
// The app: loads the packs, holds settings and progress, and shows the screen of the current route.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { buildDictionary } from './engine';
import { AppContext, loadCourse, loadPacks, loadProgress, loadSettings, saveCourse, saveProgress, saveSettings } from './store';
import type { AppState, CourseProgress, LoadedPacks, PracticeProgress, Route, Settings } from './types';
import { AboutScreen } from './ui/about/AboutScreen';
import { DictionaryScreen } from './ui/dictionary/DictionaryScreen';
import { WordScreen } from './ui/dictionary/WordScreen';
import { Home } from './ui/home/Home';
import { LearnScreen } from './ui/learn/LearnScreen';
import { LessonScreen } from './ui/learn/LessonScreen';
import { ReviewScreen } from './ui/learn/ReviewScreen';
import { ReadListScreen } from './ui/read/ReadListScreen';
import { ReadTextScreen } from './ui/read/ReadTextScreen';
import { ConverterScreen } from './ui/runes/ConverterScreen';
import { PracticeScreen } from './ui/runes/PracticeScreen';
import { RuneChartScreen } from './ui/runes/RuneChartScreen';
import { SettingsScreen } from './ui/settings/SettingsScreen';
import { TranslateScreen } from './ui/translate/TranslateScreen';
import { Placeholder } from './ui/shell/Placeholder';
import { useRoute } from './ui/shell/router';
import { NOTICE_TEXT, Shell } from './ui/shell/Shell';

/** The screen of a route. The one place that maps routes to screen components. */
export function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case 'home':
      return <Home />;
    case 'dictionary':
      return <DictionaryScreen q={route.q} label={route.label} />;
    case 'word':
      return <WordScreen entryKey={route.key} />;
    case 'runes':
      return <RuneChartScreen />;
    case 'convert':
      return <ConverterScreen />;
    case 'practice':
      return <PracticeScreen />;
    case 'read':
      return <ReadListScreen />;
    case 'text':
      return <ReadTextScreen textId={route.id} />;
    case 'settings':
      return <SettingsScreen />;
    case 'about':
      return <AboutScreen />;
    case 'learn':
      return <LearnScreen />;
    case 'lesson':
      return <LessonScreen key={route.id} lessonId={route.id} />;
    case 'review':
      return <ReviewScreen />;
    case 'translate':
      return <TranslateScreen from={route.from} q={route.q} />;
    case 'not-found':
      return <Placeholder title="Page not found" note="There is nothing at this address." />;
  }
}

export function App() {
  const route = useRoute();
  const [packs, setPacks] = useState<LoadedPacks | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettingsState] = useState<Settings>(loadSettings);
  const [progress, setProgressState] = useState<PracticeProgress>(loadProgress);
  const [course, setCourseState] = useState<CourseProgress>(loadCourse);

  useEffect(() => {
    loadPacks().then(setPacks, (e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  const dict = useMemo(
    () => (packs ? buildDictionary(packs, { showGame: settings.showGame, showProject: settings.showProject }) : null),
    [packs, settings.showGame, settings.showProject],
  );

  if (error !== null) {
    return (
      <Shell route={route}>
        <section role="alert">
          <h1>The app could not start</h1>
          <p>{error}</p>
        </section>
      </Shell>
    );
  }
  if (packs === null || dict === null) {
    return (
      <Shell route={route}>
        <p role="status">Loading…</p>
      </Shell>
    );
  }

  const state: AppState = {
    packs,
    dict,
    settings,
    setSettings(patch) {
      const next = { ...settings, ...patch };
      setSettingsState(next);
      saveSettings(next);
    },
    progress,
    setProgress(next) {
      setProgressState(next);
      saveProgress(next);
    },
    course,
    setCourse(next) {
      setCourseState(next);
      saveCourse(next);
    },
  };

  return (
    <AppContext.Provider value={state}>
      <Shell route={route}>
        {settings.noticeSeen ? null : (
          <aside class="notice" aria-label="Notice">
            <p>{NOTICE_TEXT}</p>
            <button type="button" onClick={() => state.setSettings({ noticeSeen: true })}>
              I understand
            </button>
          </aside>
        )}
        <Screen route={route} />
      </Shell>
    </AppContext.Provider>
  );
}
