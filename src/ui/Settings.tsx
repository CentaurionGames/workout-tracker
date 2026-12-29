import { useEffect } from 'react';
import { useWide } from '../app/hooks';
import { store, useApp } from '../app/store';
import { DEFAULT_PAIN_LIMITS, type PainLimits } from '../logic/pain';
import { Icon } from './bits';
import { DataPanel } from './DataPanel';
import { LegSettings } from './LegAttachment';
import { SyncPanel } from './SyncPanel';

export function Settings({ section }: { section?: string }) {
  const { settings } = useApp();
  const wide = useWide();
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
      <header className="row gap12 start">{!wide && <a className="icon-btn" href="#/" aria-label="Back to Today"><Icon name="back" /></a>}<h1>Settings</h1></header>
      <div className="cols even">
        <div className="stack">
          <a className="panel row plain setting-link" href="#/plan">
            <span><strong>Edit workouts</strong><span className="quiet">Exercises, sets, reps and training days</span></span>
            <Icon name="next" />
          </a>
          <LegSettings />
          <section className="panel stack">
            <h2>Pain limits</h2>
            {limit('reduceFrom', 'Leg work off from', 1, settings.painLimits.restFrom - 1)}
            {limit('restFrom', 'Rest day from', settings.painLimits.reduceFrom + 1, 10)}
            <p className="quiet">These are a cautious starting point, not medical advice. Change them if a clinician gives you different ones.</p>
            {(settings.painLimits.reduceFrom !== DEFAULT_PAIN_LIMITS.reduceFrom || settings.painLimits.restFrom !== DEFAULT_PAIN_LIMITS.restFrom)
              && <button className="chip" onClick={() => store.saveSettings({ painLimits: DEFAULT_PAIN_LIMITS })}>Back to the starting limits</button>}
          </section>
          <section className="panel stack">
            <h2>Timer sound</h2>
            <label className="row setting">
              <span>Sound when a rest or stretch ends</span>
              <input type="checkbox" className="switch" checked={settings.restSound}
                onChange={(e) => store.saveSettings({ restSound: e.target.checked })} />
            </label>
            <p className="quiet">It may not play if your phone is locked, on silent, or showing another app. The rest timer itself stays right.</p>
            <a className="row plain setting-link" href="#/boxing/setup"><span><strong>Boxing sounds</strong></span><Icon name="next" /></a>
          </section>
        </div>
        <div className="stack">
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
      </div>
    </main>
  );
}
