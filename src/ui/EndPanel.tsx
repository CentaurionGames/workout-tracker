import { useState } from 'react';
import { go } from '../app/hooks';
import { historyOf, store, useApp } from '../app/store';
import type { Session } from '../data/types';
import { countsAsFinished, indexOf } from '../logic/sessions';
import { setCounts } from '../logic/workout';
import { PainScale } from './bits';

/** The pain check after a workout, then Finish. Used when every set is done and when ending early. */
export function EndPanel({ session, early }: { session: Session; early: boolean }) {
  const app = useApp();
  const [pain, setPain] = useState<number | null>(null);
  const index = indexOf(historyOf(app));
  const { logged, planned } = setCounts(session, index);
  const counts = countsAsFinished({ ...session, status: 'finished' }, index);
  const toGo = Math.ceil(planned / 2) - logged;

  if (logged === 0) {
    return (
      <>
        <p>Nothing is logged yet, so this workout will wait for you.</p>
        <button className="btn primary" onClick={() => { store.deleteSession(session.id); go('', true); }}>Leave workout</button>
      </>
    );
  }
  const end = (score: number | null) => {
    store.endWorkout(session, counts ? 'finished' : 'ended', score);
    go(`finish/${session.id}`, true);
  };
  return (
    <>
      {early && (
        <p>
          {logged} of {planned} sets are logged, and they're all kept.{' '}
          {counts ? 'That counts as a finished session.'
            : `${toGo} more ${toGo === 1 ? 'set' : 'sets'} would make it a finished session, but stopping is fine.`}
        </p>
      )}
      <PainScale id="pain-after" label="Foot and ankle pain now" value={pain} onChange={setPain} />
      <button className="btn primary" disabled={pain === null} onClick={() => end(pain)}>
        {early ? 'End workout' : 'Finish workout'}
      </button>
      <button className="text-link" onClick={() => end(null)}>{early ? 'End' : 'Finish'} without a score</button>
    </>
  );
}
