import { useState } from 'react';
import { localDate, store, useApp } from '../app/store';
import { LEG_EXTENSION_CHECKLIST } from '../config/exercises';
import { inPlan, usesLegAttachment, withLegAttachment, withoutLegAttachment } from '../config/plan';
import { PLATE_LOADS } from '../config/weights';
import { Icon, Sheet } from './bits';

/** The safety checks, then the switch. Used from Today the first time, and from Settings after that. */
export function LegSetup({ onDone }: { onDone?: () => void }) {
  const { settings, sessions } = useApp();
  const { plan } = settings;
  const on = usesLegAttachment(plan);
  const [curls, setCurls] = useState(inPlan(plan, ['leg-curl']));
  const ticked = LEG_EXTENSION_CHECKLIST.map((_, i) => settings.legExtensionChecks[i] ?? false);
  const allowed = ticked.every(Boolean);
  const busy = sessions.some((s) => s.status === 'active');
  const put = (text: string, to: typeof plan) => store.edit(text, [{ put: 'settings', value: { ...store.get().settings, plan: to } }]);
  return (
    <div className="stack">
      <p className="quiet">Leg extensions take the place of {plan.workouts.some((w) => w.id === 'split-2') ? 'the glute bridge' : 'the side-lying leg raise'} in your workouts. They start with no plates, then go up through 5, 10, 15, 20, 25 and 30 kg as your reps climb.</p>
      <div className="checks">
        {LEG_EXTENSION_CHECKLIST.map((text, i) => (
          <label className="row setting check" key={text}>
            <input type="checkbox" checked={ticked[i]} onChange={(e) => {
              const next = ticked.map((t, j) => (j === i ? e.target.checked : t));
              store.saveSettings({ legExtensionChecks: next, ...(on && !next.every(Boolean) ? { plan: withoutLegAttachment(plan) } : {}) });
            }} />
            <span>{text}</span>
          </label>
        ))}
        <label className="row setting check">
          <input type="checkbox" checked={curls} onChange={(e) => {
            setCurls(e.target.checked);
            if (on) put(e.target.checked ? 'Leg curls added' : 'Leg curls taken out', withLegAttachment(plan, e.target.checked));
          }} />
          <span>It does lying leg curls too, and I want them in <span className="quiet">(optional)</span></span>
        </label>
      </div>
      {on ? <button className="btn" disabled={busy} onClick={() => { put('Leg attachment taken out', withoutLegAttachment(plan)); setCurls(false); }}>Take it out of my workouts</button>
        : <button className="btn primary" disabled={!allowed} onClick={() => { put('Leg attachment added', withLegAttachment(plan, curls)); onDone?.(); }}>
            {allowed ? 'Add it to my workouts' : 'Tick the first three to add it'}</button>}
      <p className="quiet small">It's leg work, so it stays off on sore days. Load it with plates only.</p>
    </div>
  );
}

export function LegSettings() {
  const { settings } = useApp();
  const on = usesLegAttachment(settings.plan);
  const [plates, setPlates] = useState((settings.plateKg.length > 0 ? settings.plateKg : PLATE_LOADS).join(', '));
  const parsed = plates.split(/[,\s]+/).filter(Boolean).map(Number);
  const valid = parsed.length <= 14 && parsed.every((kg) => kg > 0 && kg <= 50);
  return (
    <details className="panel" id="legs">
      <summary><h2>Leg attachment</h2><span className="quiet">{on ? 'On' : 'Off'}</span><Icon name="down" /></summary>
      <LegSetup />
      {on && (
        <label className="stack setting">
          <span>Weights you can load, in kg</span>
          <input type="text" inputMode="text" value={plates} onChange={(e) => setPlates(e.target.value)}
            onBlur={() => { if (valid) store.saveSettings({ plateKg: parsed.join() === PLATE_LOADS.join() ? [] : [...new Set(parsed)].sort((a, b) => a - b) }); }} />
          <span className={valid ? 'quiet small' : 'problem'}>{valid ? 'Set for your two 5s and two 10s. Change it if you get more plates.' : 'Use up to 14 numbers with commas between, such as 5, 10, 15.'}</span>
        </label>
      )}
    </details>
  );
}

const ASKED = 'legs:asked';

/** Offered once, until it is added or turned down. It stays in Settings either way. */
export function LegCard() {
  const { settings } = useApp();
  const [open, setOpen] = useState(false);
  const done = () => store.mark('seen', { [ASKED]: localDate() });
  if (!open && (settings.seen[ASKED] || usesLegAttachment(settings.plan))) return null;
  return (
    <section className="panel stack">
      <div><strong>Put your new plates to work</strong>
        <p className="quiet">Your bench's leg attachment is ready to join your leg day. There are three quick safety checks first. You can also do this later in Settings.</p></div>
      <div className="row gap12">
        <button className="btn grow" onClick={() => setOpen(true)}>Set it up</button>
        <button className="btn" onClick={done}>Not now</button>
      </div>
      {open && <Sheet title="Leg attachment" onClose={() => { setOpen(false); if (usesLegAttachment(store.get().settings.plan)) done(); }}><LegSetup onDone={() => { setOpen(false); done(); }} /></Sheet>}
    </section>
  );
}
