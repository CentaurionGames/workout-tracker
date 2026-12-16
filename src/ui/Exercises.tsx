import { useState } from 'react';
import { useApp } from '../app/store';
import { EXERCISES, exercisesFor, type ExerciseId } from '../config/exercises';
import { Icon } from './bits';
import { HowToSheet } from './HowTo';

export function Exercises() {
  const { settings } = useApp();
  const [open, setOpen] = useState<ExerciseId | null>(null);
  return (
    <main className="page">
      <h1>Exercises</h1>
      {(['A', 'B'] as const).map((w) => (
        <section key={w}>
          <h2>Workout {w}</h2>
          <ul className="list panel">
            {exercisesFor(w, settings.useLegExtension).map((id) => {
              const ex = EXERCISES[id];
              return (
                <li key={id}>
                  <button className="list-main" onClick={() => setOpen(id)}>
                    <strong>{ex.name}</strong>
                    <span className="quiet">{ex.sets} sets of {ex.lo === ex.hi ? ex.lo : `${ex.lo}–${ex.hi}`}{ex.sides === 2 && ' each side'}</span>
                  </button>
                  <Icon name="next" />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {open && <HowToSheet id={open} onClose={() => setOpen(null)} />}
    </main>
  );
}
