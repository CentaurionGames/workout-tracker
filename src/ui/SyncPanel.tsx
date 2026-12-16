import { useState, type FormEvent } from 'react';
import { resetPassword, retrySync, signIn, signOut, upload, useAccount, type AccountState } from '../app/account';
import { useApp } from '../app/store';
import { Sheet } from './bits';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function statusText({ phase, status }: AccountState): string {
  if (phase === 'starting') return 'Connecting';
  if (phase !== 'on') return 'Saved on this device';
  switch (status.state) {
    case 'synced': return 'Synced';
    case 'syncing': return 'Syncing';
    case 'offline': return status.unsent > 0 ? `Saved on this device. ${plural(status.unsent, 'change')} will sync when you're back online`
      : "Saved on this device. It will sync when you're back online";
    case 'not-allowed': return "Not syncing: Firebase won't let this login in. Check the rules step in the setup guide";
    case 'newer-version': return 'Not syncing: another device has a newer version of the app. Update this one to carry on';
  }
}

/** One quiet line on the Today screen. */
export function SyncLine() {
  const account = useAccount();
  if (account.phase === 'off' || account.phase === 'out') return null;
  if (account.phase === 'link') return <p className="sync-line"><a href="#/settings/sync">Finish turning on sync</a></p>;
  return <p className="sync-line quiet" role="status">{statusText(account)}</p>;
}

export function SyncPanel() {
  const account = useAccount();
  const { sessions } = useApp();
  const [leaving, setLeaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  if (account.phase === 'off') return null;
  const { unsent, state } = account.status;
  const bad = account.phase === 'on' && (state === 'not-allowed' || state === 'newer-version');
  const leave = async () => { setProblem(await signOut()); setLeaving(false); };

  return (
    <section className="panel stack" id="sync">
      <h2>Sync</h2>
      {account.phase === 'out' ? <SignIn /> : account.phase === 'link' ? (
        <>
          <div>
            <strong>Add this device's workouts to your account?</strong>
            <p className="quiet">{plural(sessions.length, 'session')} will be uploaded and joined with anything already there. They stay on this device too.</p>
          </div>
          <button className="btn primary" onClick={() => void upload()}>Upload {plural(sessions.length, 'session')}</button>
          <button className="text-link" onClick={() => void leave()}>Not now, sign out</button>
        </>
      ) : (
        <>
          <div>
            <p role="status" className={bad ? 'problem' : ''}>{statusText(account)}</p>
            {account.email && <p className="quiet small">Signed in as {account.email}</p>}
          </div>
          {(bad || state === 'offline') && account.phase === 'on' && <button className="btn" onClick={retrySync}>Try again</button>}
          <button className="text-link" onClick={() => (unsent > 0 ? setLeaving(true) : void leave())}>Sign out</button>
        </>
      )}
      {problem && <p className="problem" role="alert">{problem}</p>}
      {leaving && (
        <Sheet title="Sign out before syncing?" onClose={() => setLeaving(false)}>
          <p>{plural(unsent, 'change')} on this device {unsent === 1 ? "hasn't" : "haven't"} reached your account yet. They stay here, and sync the next time you sign in on this device.</p>
          <button className="btn" onClick={() => void leave()}>Sign out anyway</button>
        </Sheet>
      )}
    </section>
  );
}

function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const problem = await signIn(email, password);
    setBusy(false);
    if (problem) setMessage({ text: problem, bad: true });
    else setPassword('');
  };
  const forgot = async () => {
    if (!email.trim()) return setMessage({ text: 'Type your email first, then tap this again.', bad: true });
    const problem = await resetPassword(email);
    setMessage(problem ? { text: problem, bad: true }
      : { text: 'If that login exists, an email with a reset link is on its way. Check your junk folder too.', bad: false });
  };
  return (
    <form className="stack" onSubmit={(e) => void submit(e)}>
      <p className="quiet">Sign in to keep your workouts the same on every device. The app works without it too.</p>
      <label className="stack gap8 setting"><span>Email</span>
        <input className="field" type="email" name="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="stack gap8 setting"><span>Password</span>
        <input className="field" type="password" name="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {message && <p className={message.bad ? 'problem' : 'quiet'} role="alert">{message.text}</p>}
      <button className="btn primary" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button>
      <button type="button" className="text-link" onClick={() => void forgot()}>Forgot password</button>
    </form>
  );
}
