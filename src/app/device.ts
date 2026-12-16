import type { Session } from '../data/types';

const KEY = 'workout-tracker:device';

function readId(): string {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return saved;
    const id = Array.from(crypto.getRandomValues(new Uint32Array(2)), (n) => n.toString(36)).join('');
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    return 'unknown';
  }
}

export function deviceName(agent: string, touchPoints = 0): string {
  if (/iPhone/.test(agent)) return 'iPhone';
  // iPads say they are Macs, but no Mac has a touchscreen.
  if (/iPad/.test(agent) || (/Macintosh/.test(agent) && touchPoints > 1)) return 'iPad';
  if (/Macintosh/.test(agent)) return 'Mac';
  if (/Android/.test(agent)) return 'Android phone';
  if (/Windows/.test(agent)) return 'Windows PC';
  return 'other device';
}

export const THIS_DEVICE = {
  id: readId(),
  name: typeof navigator === 'undefined' ? 'other device' : deviceName(navigator.userAgent ?? '', navigator.maxTouchPoints),
};

export const isElsewhere = (s: Session): boolean => s.device !== undefined && s.device.id !== THIS_DEVICE.id;

/** The workout under way, this device's own first. */
export const activeSession = (sessions: readonly Session[]): Session | undefined => {
  const active = sessions.filter((s) => s.status === 'active');
  return active.find((s) => !isElsewhere(s)) ?? active[0];
};
