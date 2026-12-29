import { useRef, useState } from 'react';
import { useAccount } from '../app/account';
import { useToday } from '../app/hooks';
import { everything, historyOf, store, useApp } from '../app/store';
import { readBackup, toBackup, toCsv, type BackupPreview } from '../data/backup';
import { levelFor } from '../game/levels';
import { totalXp } from '../game/xp';
import { plural, shortDate } from '../logic/describe';
import { Sheet } from './bits';

/** The iPhone share sheet can save to Files. Elsewhere it is an ordinary download. */
export async function saveFile(name: string, contents: string, type: string): Promise<void> {
  const file = new File([contents], name, { type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

const BIGGEST_BACKUP = 50_000_000;

export function DataPanel() {
  const app = useApp();
  const { phase, status } = useAccount();
  const today = useToday();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const busy = app.sessions.some((s) => s.status === 'active');
  const logged = [plural(app.sessions.length, 'workout'), plural(app.boxing.length, 'boxing workout'), plural(app.pushups.length, 'pushup set')].filter((x) => !x.startsWith('0 '));
  const empty = logged.length === 0;

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setProblem(null);
    try {
      if (file.size > BIGGEST_BACKUP) throw new Error('That file is too big to be a backup from this app.');
      setPreview(readBackup(await file.text()));
    } catch (e) {
      setProblem((e as Error).message);
    }
  };
  return (
    <section className="panel stack" id="data">
      <div><h2>Your data</h2><p className="quiet">{app.error ?? (phase === 'on' && status.state === 'synced'
        ? 'Saved on this device and in your account. An extra backup now and then is still a good idea.'
        : phase === 'on' ? 'Saved on this device. An extra backup now and then is still a good idea.'
        : 'Saved on this device only, for now. Save a backup now and then, and keep it somewhere else.')}</p></div>
      <button className="btn" disabled={empty} onClick={() => void saveFile(`workouts-backup-${today}.json`, toBackup(app), 'application/json')}>Save a backup</button>
      <button className="btn" disabled={app.sessions.length === 0} onClick={() => void saveFile(`workouts-${today}.csv`, toCsv(app), 'text/csv')}>Export spreadsheet</button>
      <button className="btn" disabled={busy} onClick={() => input.current!.click()}>Restore a backup</button>
      {busy && <p className="quiet small">Finish your workout before restoring.</p>}
      <input ref={input} type="file" accept=".json,application/json" hidden aria-label="Backup file"
        onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ''; }} />
      {problem && <p className="problem" role="alert">{problem}</p>}
      {preview && (
        <Sheet title="Restore this backup?" onClose={() => setPreview(null)}>
          <ul className="rows">
            <li><span>Sessions</span><strong>{preview.sessions}</strong></li>
            <li><span>Sets</span><strong>{preview.sets}</strong></li>
            {preview.from && <li><span>Dates</span><strong>{shortDate(preview.from, today)} to {shortDate(preview.to!, today)}</strong></li>}
            <li><span>Level</span><strong>{levelFor(totalXp(historyOf(preview.data))).level}</strong></li>
          </ul>
          <p>{empty ? 'Nothing is logged on this device yet, so nothing will be lost.'
            : `This replaces everything on this device now (${logged.join(', ')})${phase === 'on' ? ', and on every device you sync with' : ''}. Save a backup of those first if you want to keep them.`}</p>
          <button className="btn primary" onClick={() => { store.edit('Backup restored', everything(preview.data)); setPreview(null); }}>
            {empty ? 'Restore' : 'Replace and restore'}</button>
        </Sheet>
      )}
    </section>
  );
}
