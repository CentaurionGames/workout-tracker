import { useMemo } from 'react';
import { journey, type Journey } from '../game/journey';
import { themeOf, faded } from './look';
import { shown, type Shown } from '../game/show';
import type { Theme } from '../game/secrets';
import { historyOf, useApp, type AppState } from './store';

let last: { of: readonly (readonly unknown[])[]; value: Journey } | null = null;
/**
 * Goes through the whole history, so it is only done again when that changes. The workout under way
 * is left out, so logging a set never has to wait for it.
 */
export function journeyOf(app: AppState): Journey {
  const active = new Set(app.sessions.filter((s) => s.status === 'active').map((s) => s.id));
  const of = [
    app.sessions.filter((s) => !active.has(s.id)), active.size ? app.sets.filter((s) => !active.has(s.sessionId)) : app.sets,
    app.adjustments, [app.settings.plan], app.settings.plateKg, app.boxing,
  ];
  if (!last || of.some((list, i) => list.length !== last!.of[i]!.length || list.some((x, j) => x !== last!.of[i]![j]))) last = { of, value: journey(historyOf(app)) };
  return last.value;
}

export function useRewards(): { journey: Journey; shown: Shown } {
  const app = useApp();
  const now = journeyOf(app);
  const { found, seen } = app.settings;
  return { journey: now, shown: useMemo(() => shown(now, { found, seen }), [now, found, seen]) };
}

export function fullTheme(id: string, app: Pick<AppState, 'sessions'>): Theme {
  const theme = themeOf(id);
  return theme.id === 'yesterday' ? faded(app.sessions.map((s) => s.look?.theme), theme) : theme;
}
