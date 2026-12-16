import { useMemo } from 'react';
import { useToday } from '../app/hooks';
import { historyOf, useApp } from '../app/store';
import { levelFor, xpForLevel } from '../game/levels';
import { totalXp } from '../game/xp';
import { streak } from '../logic/streak';
import { Icon } from './bits';
import { SyncLine } from './SyncPanel';

const LINKS = [['', 'Today', 'home'], ['progress', 'Progress', 'chart'], ['history', 'History', 'list'],
  ['exercises', 'Exercises', 'dumbbell'], ['settings', 'Settings', 'settings']] as const;
const UNDER: Record<string, string> = { exercise: 'progress', session: 'history', plan: 'settings' };

/** The left menu on a tablet or computer. */
export function Side({ page }: { page: string }) {
  const app = useApp();
  const today = useToday();
  const { level, into, toNext, weeks, freezes } = useMemo(() => {
    const history = historyOf(app);
    return { ...levelFor(totalXp(history)), ...streak(history, today) };
  }, [app, today]);
  return (
    <div className="side">
      <div className="side-level">
        <strong>Level {level}</strong>
        <div className="bar"><div style={{ transform: `scaleX(${into / (xpForLevel(level + 1) - xpForLevel(level))})` }} /></div>
        <p className="quiet">{toNext.toLocaleString('en-GB')} XP to level {level + 1}</p>
        {weeks > 0 && <p className="quiet">{weeks}-week streak{freezes > 0 && <><br />{freezes} {freezes === 1 ? 'freeze' : 'freezes'} saved</>}</p>}
      </div>
      <nav aria-label="Main">
        {LINKS.map(([path, label, icon]) => (
          <a key={path} href={`#/${path}`} aria-current={(UNDER[page] ?? page) === path ? 'page' : undefined}><Icon name={icon} />{label}</a>
        ))}
      </nav>
      <SyncLine />
    </div>
  );
}
