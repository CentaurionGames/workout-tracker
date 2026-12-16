import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useRoute } from './app/hooks';
import { store, useApp } from './app/store';
import { catalogOf } from './config/plan';
import { Icon } from './ui/bits';
import { Exercises } from './ui/Exercises';
import { Finish } from './ui/Finish';
import { History, SessionDetail } from './ui/History';
import { ExerciseProgress, Progress } from './ui/Progress';
import { PlanEditor } from './ui/PlanEditor';
import { Settings } from './ui/Settings';
import { Today } from './ui/Today';
import { Workout } from './ui/Workout';

const TABS = [['', 'Today', 'home'], ['progress', 'Progress', 'chart'], ['exercises', 'Exercises', 'dumbbell']] as const;
const UNDER_PROGRESS = ['history', 'exercise', 'session'];

export function App() {
  const [page = '', id = ''] = useRoute();
  const { ready, error, sessions, settings } = useApp();
  const update = useUpdate();
  useEffect(() => { if (page !== 'settings' || !id) window.scrollTo(0, 0); }, [page, id]);

  const banner = error && (
    <div className="banner" role="alert">{error}
      <button className="chip" onClick={() => void (ready ? store.flush() : store.load())}>Try again</button>
    </div>
  );
  if (!ready) return <>{banner}</>;
  if (page === 'workout') return <>{banner}<Workout /></>;
  if (page === 'finish') return <Finish key={id} id={id} />;

  const busy = sessions.some((s) => s.status === 'active');
  return (
    <>
      {banner}
      {update.waiting && !busy && (
        <div className="banner">Update available <button className="chip" onClick={update.apply}>Update now</button></div>
      )}
      {page === 'exercises' ? <Exercises /> : page === 'settings' ? <Settings section={id} />
        : page === 'plan' ? <PlanEditor workoutId={id} />
        : page === 'progress' ? <Progress /> : page === 'history' ? <History />
        : page === 'exercise' && id in catalogOf(settings.plan) ? <ExerciseProgress key={id} id={id} />
        : page === 'session' ? <SessionDetail key={id} id={id} /> : <Today />}
      <UndoBar />
      <nav className="tabs">
        {TABS.map(([path, label, icon]) => (
          <a key={path} href={`#/${path}`} aria-current={(UNDER_PROGRESS.includes(page) ? 'progress' : page) === path ? 'page' : undefined}><Icon name={icon} /><span>{label}</span></a>
        ))}
      </nav>
    </>
  );
}

const UNDO_MS = 8000;

function UndoBar() {
  const { undo } = useApp();
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(store.forgetUndo, UNDO_MS);
    return () => clearTimeout(t);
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
