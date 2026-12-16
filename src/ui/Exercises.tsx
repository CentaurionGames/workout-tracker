import { useState } from 'react';
import { useApp, useExercise } from '../app/store';
import type { ExerciseId } from '../config/exercises';
import { exercisesFor } from '../config/plan';
import { Icon } from './bits';
import { HowToSheet } from './HowTo';

export function Exercises() {
  const { settings } = useApp();
  const exercise = useExercise();
  const [open, setOpen] = useState<ExerciseId | null>(null);
  return (
    <main className="page">
      <h1>Exercises</h1>
      <div className="cards">
        {settings.plan.workouts.filter((w) => w.exercises.length > 0).map((w) => (
          <section key={w.id}>
            <h2>{w.name}</h2>
            <ul className="list panel">
              {exercisesFor(w.id, settings.useLegExtension, settings.plan).map((id) => {
                const ex = exercise(id);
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
      </div>
      {open && <HowToSheet id={open} onClose={() => setOpen(null)} />}
    </main>
  );
}
