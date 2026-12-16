import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useRoute } from './app/hooks';
import { store, useApp } from './app/store';
import { Icon } from './ui/bits';
import { Exercises } from './ui/Exercises';
import { Finish } from './ui/Finish';
import { Settings } from './ui/Settings';
import { Today } from './ui/Today';
import { Workout } from './ui/Workout';

const TABS = [['', 'Today', 'home'], ['progress', 'Progress', 'chart'], ['exercises', 'Exercises', 'dumbbell']] as const;

export function App() {
  const [page = '', id = ''] = useRoute();
  const { ready, error, sessions } = useApp();
  const update = useUpdate();
  useEffect(() => { window.scrollTo(0, 0); }, [page, id]);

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
      {page === 'exercises' ? <Exercises /> : page === 'settings' ? <Settings />
        : page === 'progress' ? <ProgressSoon /> : <Today />}
      <nav className="tabs">
        {TABS.map(([path, label, icon]) => (
          <a key={path} href={`#/${path}`} aria-current={page === path ? 'page' : undefined}><Icon name={icon} /><span>{label}</span></a>
        ))}
      </nav>
    </>
  );
}

const ProgressSoon = () => (
  <main className="page"><h1>Progress</h1>
    <p className="quiet">Your charts and history arrive in the next update. Everything you log now will be in them.</p></main>
);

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
