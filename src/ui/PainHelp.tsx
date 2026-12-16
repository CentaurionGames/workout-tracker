import { useState } from 'react';
import { go } from '../app/hooks';
import { store } from '../app/store';
import type { Session } from '../data/types';
import { Sheet } from './bits';

/** Always on show. During a workout it can end it on the spot. */
export function PainHelp({ session }: { session?: Session }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="text-link small" onClick={() => setOpen(true)}>Sharp pain, new swelling or numbness?</button>
      {open && (
        <Sheet title="Stop for today" onClose={() => setOpen(false)}>
          <p>Stop exercising and get it checked by a doctor or physio before you train again.</p>
          <p>If it is severe, you can't put weight on it, or the numbness is spreading, get medical help now.</p>
          {session && (
            <>
              <p className="quiet">Everything you've logged is saved, and stopping costs you nothing.</p>
              <button className="btn primary" onClick={() => { store.stopForPain(session); go('', true); }}>End workout now</button>
            </>
          )}
        </Sheet>
      )}
    </>
  );
}
