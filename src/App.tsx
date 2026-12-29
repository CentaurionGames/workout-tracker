import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useRoute, useWide } from './app/hooks';
import { paint } from './app/look';
import { fullTheme, journeyOf } from './app/rewards';
import { store, useApp } from './app/store';
import { catalogOf } from './config/plan';
import { Icon } from './ui/bits';
import { Boxing } from './ui/Boxing';
import { Collection } from './ui/Collection';
import { Exercises } from './ui/Exercises';
import { Finish } from './ui/Finish';
import { History, SessionDetail } from './ui/History';
import { HistoryTable } from './ui/HistoryTable';
import { Recap } from './ui/Moments';
import { ExerciseProgress, Progress } from './ui/Progress';
import { PlanEditor } from './ui/PlanEditor';
import { Settings } from './ui/Settings';
import { Side } from './ui/Side';
import { StretchPage } from './ui/Stretch';
import { Today } from './ui/Today';
import { Workout } from './ui/Workout';
import { Pushups } from './ui/Pushups';

// For checking how things look while developing. The published app never has it.
const Preview = import.meta.env.DEV ? lazy(() => import('./ui/Preview')) : null;
const TABS = [['', 'Today', 'home'], ['boxing', 'Boxing', 'glove'], ['stretch', 'Stretch', 'stretch'], ['progress', 'Progress', 'chart'], ['exercises', 'Exercises', 'dumbbell']] as const;
const UNDER_PROGRESS = ['history', 'exercise', 'session'];

export function App() {
  const [page = '', id = ''] = useRoute();
  const app = useApp();
  const { ready, error, sessions, settings } = app;
  // Only the faded theme depends on past workouts.
  useLayoutEffect(() => paint(fullTheme(settings.theme, app)), [settings.theme, settings.theme === 'yesterday' && sessions]);
  const update = useUpdate();
  const wide = useWide();
  // On a wide screen every session opens in the same table, so that counts as one page.
  const table = wide && (page === 'history' || page === 'session');
  useDirection(page, id);
  usePageChange(table ? 'history' : `${page}/${id}`, (page === 'settings' || page === 'boxing') && id !== '', ready);

  const banner = error && (
    <div className="banner" role="alert">{error}
      <button className="chip" onClick={() => void (ready ? store.flush() : store.load())}>Try again</button>
    </div>
  );
  if (!ready) return <>{banner}</>;
  if (Preview && page === 'preview') return <Suspense><Preview what={id} /></Suspense>;
  if (page === 'workout') return <>{banner}<Workout /></>;
  if (page === 'finish') return <Finish key={id} id={id} />;

  const tab = TABS.findIndex(([path]) => path === (UNDER_PROGRESS.includes(page) ? 'progress' : page));
  const busy = sessions.some((s) => s.status === 'active');
  if (page === '' && !busy && settings.extras !== 'off' && !settings.seen.recap && journeyOf(app).rewards.length > 0) return <>{banner}<Recap /></>;
  return (
    <div className="shell">
      {wide && <Side page={page} />}
      <div className="content">
        {banner}
        {update.waiting && !busy && (
          <div className="banner">Update available <button className="chip" onClick={update.apply}>Update now</button></div>
        )}
        {table ? <HistoryTable id={id} /> : page === 'exercises' ? <Exercises /> : page === 'settings' ? <Settings section={id} />
          : page === 'collection' ? <Collection key={id} part={id} />
          : page === 'plan' ? <PlanEditor workoutId={id} />
          : page === 'boxing' ? <Boxing section={id} />
          : page === 'pushups' ? <Pushups />
          : page === 'stretch' ? <StretchPage id={id} />
          : page === 'progress' ? <Progress /> : page === 'history' ? <History />
          : page === 'exercise' && id in catalogOf(settings.plan) ? <ExerciseProgress key={id} id={id} />
          : page === 'session' ? <SessionDetail key={id} id={id} /> : <Today />}
      </div>
      <UndoBar />
      {!wide && (
        <nav className="tabs" aria-label="Main" style={{ '--tab': tab } as React.CSSProperties} data-none={tab < 0 || undefined}>
          {TABS.map(([path, label, icon]) => (
            <a key={path} href={`#/${path}`} aria-current={TABS[tab]?.[0] === path ? 'page' : undefined}><Icon name={icon} /><span>{label}</span></a>
          ))}
        </nav>
      )}
    </div>
  );
}

const DEEPER: Record<string, number> = { '': 0, boxing: 0, stretch: 0, progress: 0, exercises: 0, history: 1, exercise: 1, session: 2, plan: 2, workout: 3, finish: 4 };

/** Tells the styles which way the new page comes from: in from the right when going deeper, from the left when going back. */
function useDirection(page: string, id: string) {
  const last = useRef<{ page: string; depth: number } | null>(null);
  useLayoutEffect(() => {
    const depth = (DEEPER[page] ?? 1) + (id && ['stretch', 'plan', 'collection'].includes(page) ? 1 : 0);
    const was = last.current;
    last.current = { page, depth };
    if (was) document.documentElement.dataset.nav = depth > was.depth ? 'deeper' : depth < was.depth ? 'back' : 'across';
  }, [page, id]);
}

/** Starts each page at the top, with its heading read out and the next Tab landing after it. */
function usePageChange(page: string, keepPlace: boolean, ready: boolean) {
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!ready) return;
    const heading = document.querySelector<HTMLElement>('main h1');
    const name = page.startsWith('workout') ? 'Workout' : heading?.textContent;
    document.title = name ? `${name} | Workout tracker` : 'Workout tracker';
    const first = last.current === null;
    if (last.current === page) return;
    last.current = page;
    if (!keepPlace) window.scrollTo(0, 0);
    if (first || !heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [page, keepPlace, ready]);
}

const UNDO_MS = 8000;

function UndoBar() {
  const { undo } = useApp();
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(store.forgetUndo, UNDO_MS);
    return () => clearTimeout(t);
  }, [undo]);
  useEffect(() => {
    if (!undo) return;
    // In a text box, Ctrl or Cmd + Z takes back typing first. `data-clean` means there is none.
    const press = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest('input:not([data-clean="true"]), textarea');
      if (e.key.toLowerCase() !== 'z' || !(e.ctrlKey || e.metaKey) || e.shiftKey || typing) return;
      e.preventDefault();
      store.takeBack();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [undo]);
  return undo && (
    <div className="toast" role="status"><span>{undo.text}</span><button className="chip" onClick={store.takeBack}>Undo</button></div>
  );
}

/** Looks for a new version whenever the app is opened. It is only applied when the owner taps the button. */
function useUpdate() {
  const { needRefresh: [waiting], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine) registration.update().catch(() => {});
      });
    },
  });
  return { waiting, apply: () => void updateServiceWorker(true) };
}
