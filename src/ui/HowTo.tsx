import { useEffect, useState } from 'react';
import { useOnline } from '../app/hooks';
import type { ExerciseId, Variant } from '../config/exercises';
import { howTo } from '../config/howto';
import { localDate, store, useExercise } from '../app/store';
import { exercisesFor } from '../config/plan';
import { VARIANT_CUE } from '../logic/describe';
import { Sheet } from './bits';

export function HowToSheet({ id, variant = 'standard', onClose }:
  { id: ExerciseId; variant?: Variant; onClose: () => void }) {
  const [video, setVideo] = useState(false);
  const online = useOnline();
  const ex = useExercise()(id);
  const { steps, feel, watch, feet, videoId, videoNote } = howTo(ex);
  useEffect(() => {
    store.mark('seen', { [`howto:${id}`]: localDate() });
    const { plan, useLegExtension, seen } = store.get().settings;
    const all = plan.workouts.flatMap((w) => exercisesFor(w.id, useLegExtension, plan));
    if (all.every((x) => seen[`howto:${x}`])) store.mark('found', { 'badge:manual': localDate() });
  }, [id]);
  return (
    <Sheet title={ex.name} onClose={onClose}>
      {variant !== 'standard' && <p className="today-only"><strong>This time:</strong> {VARIANT_CUE[variant]}</p>}
      {steps.length === 0 ? <p>No notes yet. You can add some in Settings, under Edit workouts.</p>
        : <ol className="cues">{steps.map((c) => <li key={c}>{c}</li>)}</ol>}
      {(feel || watch || feet) && (
        <dl className="tips">
          {feel && <div><dt>Feel it</dt><dd>{feel}</dd></div>}
          {watch && <div><dt>Watch for</dt><dd>{watch}</dd></div>}
          {feet && <div><dt>Feet</dt><dd>{feet}</dd></div>}
        </dl>
      )}
      {videoNote && <p className="quiet small">{videoNote}</p>}
      {/* Nothing is loaded from YouTube until the button is tapped. */}
      {video && videoId && online && (
        <div className="video">
          <iframe src={`https://www.youtube-nocookie.com/embed/${videoId}?playsinline=1&rel=0`}
            title={`${ex.name} video`} referrerPolicy="strict-origin-when-cross-origin"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        </div>
      )}
      {videoId && !online && <p className="quiet">Videos need an internet connection. The steps above work offline.</p>}
      {videoId && online && (
        <button className="btn white" onClick={() => setVideo(!video)}>{video ? 'Hide video' : 'Show video'}</button>
      )}
      {videoId && (
        <a className="text-link" href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noopener">
          Open in YouTube
        </a>
      )}
    </Sheet>
  );
}
