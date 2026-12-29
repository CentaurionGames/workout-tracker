import type { ExerciseId } from '../config/exercises';
import type { History, LocalDate, Session } from '../data/types';
import { weightText } from './describe';
import { exerciseState, type ExerciseState } from './progression';
import { indexOf, inOrder } from './sessions';

/**
 * Where an exercise stood straight after a session. If it has not been done since,
 * that is where it stands today, with any choice made for next time.
 */
export function stateAfter(history: History, session: Session, id: ExerciseId, today: LocalDate): ExerciseState {
  const index = indexOf(history);
  const order = inOrder(history.sessions);
  const at = order.findIndex((s) => s.id === session.id);
  if (!order.slice(at + 1).some((s) => index.get(s, id).length > 0)) return exerciseState(history, id, today);
  const until = session.finishedAt ?? session.startedAt;
  return exerciseState({
    ...history, sessions: order.slice(0, at + 1), adjustments: history.adjustments?.filter((a) => a.createdAt <= until),
  }, id, session.localDate);
}

/** A few words on what to do next time, such as "11 reps again" or "16 kg, 8 reps". */
export function nextTimeText(state: ExerciseState): string {
  const { ex, suggestion: s } = state;
  if (ex.ladder === 'fixed') return `Hold at ${ex.hi}`;
  const last = state.entries.findLast((e) => e.outcome !== 'unfinished');
  const { kg, variant } = last ?? state;
  if (s.kg !== kg) return `${weightText(ex, s.kg)}, ${s.target} reps`;
  if (s.variant !== variant) return `${s.variant === 'standard' ? 'Usual' : 'Harder'} version, ${s.target} reps`;
  if (s.reason === 'confirm') return `${s.target} reps once more`;
  return last?.suggestion.target === s.target ? `${s.target} reps again` : `Go for ${s.target} reps`;
}

/** What was typed in a reps box: a number, null for empty, or undefined if it makes no sense. */
export function readReps(text: string): number | null | undefined {
  const t = text.trim();
  if (t === '') return null;
  return /^\d{1,2}$/.test(t) ? Number(t) : undefined;
}
