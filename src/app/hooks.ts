import { useEffect, useState, useSyncExternalStore } from 'react';
import { localDate } from './store';

const onHash = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};
const readHash = () => window.location.hash.replace(/^#\/?/, '');

/** The parts of the address after "#/", such as ["exercise", "curl"]. */
export function useRoute(): string[] {
  return useSyncExternalStore(onHash, readHash).split('/').filter(Boolean);
}

export const go = (path: string, replace = false): void => {
  if (replace) window.location.replace(`#/${path}`);
  else window.location.hash = `/${path}`;
};

/** Today's date, corrected when the app is reopened on another day. */
export function useToday(): string {
  const [today, setToday] = useState(localDate);
  useEffect(() => {
    const check = () => setToday(localDate());
    document.addEventListener('visibilitychange', check);
    const t = setInterval(check, 60_000);
    return () => { document.removeEventListener('visibilitychange', check); clearInterval(t); };
  }, []);
  return today;
}

/** Seconds until a moment, worked out from the clock each time, so locking the phone cannot upset it. */
export function useSecondsLeft(endsAt: number | null): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!endsAt) return;
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 200);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); };
  }, [endsAt]);
  // `now` can be older than a timer that has just begun.
  return endsAt ? Math.max(0, (endsAt - Math.max(now, Date.now())) / 1000) : 0;
}

/** Keeps the screen on where the browser allows it. The lock is lost in the background, so ask again. */
export function useWakeLock(): void {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    const ask = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (stopped) void lock.release();
      } catch { /* Refused, such as in Low Power Mode. The workout carries on without it. */ }
    };
    void ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', ask);
      void lock?.release();
    };
  }, []);
}

export const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

const WIDE = matchMedia('(min-width: 700px)');
/** Room for the left menu. Matches the breakpoint in styles.css. */
export const useWide = (): boolean => useSyncExternalStore((cb) => {
  WIDE.addEventListener('change', cb);
  return () => WIDE.removeEventListener('change', cb);
}, () => WIDE.matches);

export function useOnline(): boolean {
  return useSyncExternalStore((cb) => {
    window.addEventListener('online', cb);
    window.addEventListener('offline', cb);
    return () => { window.removeEventListener('online', cb); window.removeEventListener('offline', cb); };
  }, () => navigator.onLine);
}
