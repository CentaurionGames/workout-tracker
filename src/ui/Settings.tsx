import { useEffect, useState } from 'react';
import { store, useApp } from '../app/store';
import { LEG_EXTENSION_CHECKLIST } from '../config/exercises';
import { DEFAULT_PAIN_LIMITS, type PainLimits } from '../logic/pain';
import { Icon } from './bits';
import { DataPanel } from './DataPanel';
import { SyncPanel } from './SyncPanel';

export function Settings({ section }: { section?: string }) {
  const { settings } = useApp();
  useEffect(() => { if (section) document.getElementById(section)?.scrollIntoView(); }, [section]);
  const limit = (key: keyof PainLimits, label: string, min: number, max: number) => (
    <label className="row setting">
      <span>{label}</span>
      <select value={settings.painLimits[key]}
        onChange={(e) => store.saveSettings({ painLimits: { ...settings.painLimits, [key]: Number(e.target.value) } })}>
        {Array.from({ length: max - min + 1 }, (_, i) => <option key={i} value={min + i}>{min + i}</option>)}
      </select>
    </label>
  );
  return (
    <main className="page">
      <h1>Settings</h1>
      <div className="cols even">
        <div className="stack">
          <a className="panel row plain setting-link" href="#/plan">
            <span><strong>Edit workouts</strong><span className="quiet">Exercises, sets, reps and training days</span></span>
            <Icon name="next" />
          </a>
          <section className="panel stack">
            <label className="row setting"><span>Game extras</span>
              <select value={settings.extras} onChange={(e) => store.saveSettings({ extras: e.target.value as typeof settings.extras })}>
                <option value="full">Full</option><option value="quiet">Quiet</option><option value="off">Off</option>
              </select></label>
            <p className="quiet">{settings.extras === 'full' ? 'Big moments take the whole screen for a few seconds.' : settings.extras === 'quiet' ? 'Nothing takes over the screen. New things show as a line.' : 'Nothing is shown, but everything still counts in the background.'}</p>
            <a className="row plain setting-link" href="#/collection/looks"><span><strong>Themes and dials</strong></span><Icon name="next" /></a>
          </section>
          <SyncPanel />
          <DataPanel />
        </div>
        <div className="stack">
          <section className="panel stack">
            <h2>Timer sound</h2>
            <label className="row setting">
              <span>Sound when a rest or stretch ends</span>
              <input type="checkbox" className="switch" checked={settings.restSound}
                onChange={(e) => store.saveSettings({ restSound: e.target.checked })} />
            </label>
            <p className="quiet">It may not play if your phone is locked, on silent, or showing another app. The rest timer itself stays right.</p>
          </section>

          <section className="panel stack">
            <h2>Pain limits</h2>
            {limit('reduceFrom', 'Leg work off from', 1, settings.painLimits.restFrom - 1)}
            {limit('restFrom', 'Rest day from', settings.painLimits.reduceFrom + 1, 10)}
            {limit('carryOverFrom', 'Leg work off next time, after a score of', 1, 10)}
            <p className="quiet">These are a cautious starting point, not medical advice. Change them if a clinician gives you different ones.</p>
            {JSON.stringify(settings.painLimits) !== JSON.stringify(DEFAULT_PAIN_LIMITS)
              && <button className="chip" onClick={() => store.saveSettings({ painLimits: DEFAULT_PAIN_LIMITS })}>Back to the starting limits</button>}
          </section>
          <LegExtension />
        </div>
      </div>
    </main>
  );
}

function LegExtension() {
  const { settings } = useApp();
  const ticked = LEG_EXTENSION_CHECKLIST.map((_, i) => settings.legExtensionChecks[i] ?? false);
  const allowed = ticked.every(Boolean);
  const [plates, setPlates] = useState(settings.plateKg.join(', '));
  const parsed = plates.split(/[,\s]+/).filter(Boolean).map(Number);
  const valid = parsed.length <= 14 && parsed.every((kg) => kg > 0 && kg <= 50);
  return (
    <details className="panel">
      <summary><h2>Leg extension</h2><span className="quiet">{settings.useLegExtension ? 'On' : 'Off'}</span><Icon name="down" /></summary>
      <div className="stack">
        <p className="quiet">Off until every line is true. It then replaces the side-lying leg raise wherever that is in your workouts.</p>
        {LEG_EXTENSION_CHECKLIST.map((text, i) => (
          <label className="row setting check" key={text}>
            <input type="checkbox" checked={ticked[i]} onChange={(e) => {
              const next = ticked.map((t, j) => (j === i ? e.target.checked : t));
              store.saveSettings({ legExtensionChecks: next, useLegExtension: settings.useLegExtension && next.every(Boolean) });
            }} />
            <span>{text}</span>
          </label>
        ))}
        <label className="row setting">
          <span>Use leg extension</span>
          <input type="checkbox" className="switch" disabled={!allowed} checked={settings.useLegExtension}
            onChange={(e) => store.saveSettings({ useLegExtension: e.target.checked })} />
        </label>
        {settings.useLegExtension && (
          <label className="stack setting">
            <span>Total plate weights you can load, in kg</span>
            <input type="text" inputMode="text" placeholder="1.25, 2.5, 5" value={plates}
              onChange={(e) => setPlates(e.target.value)}
              onBlur={() => { if (valid) store.saveSettings({ plateKg: [...new Set(parsed)].sort((a, b) => a - b) }); }} />
            {!valid && <span className="problem">Use up to 14 numbers with commas between, such as 1.25, 2.5, 5.</span>}
          </label>
        )}
      </div>
    </details>
  );
}
