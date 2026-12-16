import { useEffect, useState, type CSSProperties } from 'react';
import { playClick, prepareSound } from '../app/sound';
import { paint, themeVars } from '../app/look';
import { fullTheme, useRewards } from '../app/rewards';
import { localDate, store, useApp } from '../app/store';
import { DEFAULT_FINISH, finishOf } from '../config/finishes';
import { DIAL_SOUNDS, LAST_KNOWN_RANK, NUMBER_STYLES, RANKS, REST_SCENES, THEMES } from '../game/secrets';
import { DialPicture } from './DialPicture';
import { Dial } from './Dial';

const HATS = 'workout-tracker:theme-changes';
/** Counts theme changes today, on this device. */
function countChange(): void {
  const today = localDate();
  try {
    const was = JSON.parse(localStorage.getItem(HATS) ?? 'null') as { day: string; n: number } | null;
    const n = was?.day === today ? was.n + 1 : 1;
    localStorage.setItem(HATS, JSON.stringify({ day: today, n }));
    if (n >= 5) store.mark('found', { 'badge:nice-hat': today });
  } catch { /* Only a small extra. */ }
}

const WEIGHTS = [5, 8, 10.5, 13.5, 16, 18.5, 24];

/** Themes, dials and the other choices. A tap tries one on, and Save keeps it. */
export function Looks() {
  const app = useApp();
  const { settings } = app;
  const { shown } = useRewards();
  const saved = { theme: settings.theme, dialFinish: finishOf(settings.dialFinish) };
  const [draft, setDraft] = useState(saved);
  const [kg, setKg] = useState(13.5);
  const changed = draft.theme !== saved.theme || draft.dialFinish !== saved.dialFinish;
  useEffect(() => {
    paint(fullTheme(draft.theme, app));
    return () => { const now = store.get(); paint(fullTheme(now.settings.theme, now)); };
  }, [draft.theme]);
  const save = () => {
    store.saveSettings({ ...draft, surprise: false });
    if (draft.theme !== saved.theme) countChange();
  };
  const hidden = THEMES.filter((t) => !shown.themes.includes(t));
  const finishes = [{ id: DEFAULT_FINISH, name: 'Midnight' }, ...RANKS].filter((f) => shown.finishes.includes(f.id));
  const nextKnown = RANKS.filter((r) => !shown.ranks.includes(r) && r.level <= LAST_KNOWN_RANK);
  const choice = (title: string, key: 'dialSound' | 'restScene' | 'numberStyle', options: readonly (readonly [string, string, ...unknown[]])[]) => (
    <label className="row setting"><span>{title}</span>
      <select value={settings[key]} onChange={(e) => { store.saveSettings({ [key]: e.target.value }); if (key === 'dialSound') { prepareSound(); playClick(e.target.value); } }}>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
  );
  const open = (n: number) => shown.opened.has(`crate:${n}`);
  return (
    <section className="looks stack" aria-label="Themes and dials">
      <div className="try-on"><Dial weights={WEIGHTS} kg={kg} onChange={(next) => { setKg(next); playClick(settings.dialSound); }} locked={false} rest={null} finish={draft.dialFinish} number={settings.numberStyle} sound={settings.dialSound !== 'off'}>
        <div className="dial-n">{kg}</div><div className="quiet">kg</div></Dial></div>
      {changed && <div className="row gap10 save-look"><button className="btn" onClick={() => setDraft(saved)}>Put it back</button><button className="btn primary" onClick={save}>Save</button></div>}
      <h2>Themes</h2>
      <div className="swatches">
        {shown.themes.map((t) => {
          const colours = themeVars(fullTheme(t.id, app));
          return (
            <button key={t.id} className="swatch" aria-pressed={draft.theme === t.id} onClick={() => setDraft({ ...draft, theme: t.id })}>
              <i style={{ background: `radial-gradient(circle at 50% 120%, ${colours['--theme-top']} 0 38%, ${colours['--theme-bottom']} 39% 52%, ${colours['--glow']} 53%)` } as CSSProperties} />{t.name}
            </button>
          );
        })}
        {hidden.map((t) => <div key={t.id} className="swatch covered"><i />{t.hint ?? '???'}</div>)}
      </div>
      <h2>Dials</h2>
      <div className="swatches">
        {finishes.map((f) => (
          <button key={f.id} className="swatch" aria-pressed={draft.dialFinish === f.id} onClick={() => setDraft({ ...draft, dialFinish: f.id })}>
            <DialPicture small finish={f.id} />{f.name}
          </button>
        ))}
        {nextKnown.map((r) => <div key={r.id} className="swatch covered"><i />{r.name}, level {r.level}</div>)}
        {nextKnown.length === 0 && shown.ranks.length < RANKS.length && <div className="swatch covered"><i />???</div>}
      </div>
      <div className="panel stack gap10">
        <label className="row setting"><span>Surprise me<br /><span className="quiet small">A different pair for each workout</span></span>
          <input type="checkbox" className="switch" checked={settings.surprise} onChange={(e) => store.saveSettings({ surprise: e.target.checked })} /></label>
        {open(2) && choice('Dial sound', 'dialSound', DIAL_SOUNDS)}
        {open(4) && choice('While resting', 'restScene', REST_SCENES.filter(([, , crate]) => !crate || open(crate)))}
        {open(9) && choice('Numbers', 'numberStyle', NUMBER_STYLES)}
      </div>
    </section>
  );
}
