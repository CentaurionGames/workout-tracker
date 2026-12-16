import { useState } from 'react';
import { useOnline } from '../app/hooks';
import { EXERCISES, type ExerciseId, type Variant } from '../config/exercises';
import { FOOT_NOTES, HOW_TO } from '../config/howto';
import { VARIANT_CUE } from '../logic/describe';
import { Sheet } from './bits';

export function HowToSheet({ id, variant = 'standard', onClose }:
  { id: ExerciseId; variant?: Variant; onClose: () => void }) {
  const [video, setVideo] = useState(false);
  const online = useOnline();
  const { cues, videoId } = HOW_TO[id];
  return (
    <Sheet title={EXERCISES[id].name} onClose={onClose}>
      <ul className="cues">
        {variant !== 'standard' && <li><strong>{VARIANT_CUE[variant]}</strong></li>}
        {cues.map((c) => <li key={c}>{c}</li>)}
      </ul>
      <div className="foot-notes">{FOOT_NOTES.map((n) => <p key={n}>{n}</p>)}</div>
      {/* Nothing is loaded from YouTube until the button is tapped. */}
      {video && videoId && online && (
        <div className="video">
          <iframe src={`https://www.youtube-nocookie.com/embed/${videoId}?playsinline=1&rel=0`}
            title={`${EXERCISES[id].name} video`} referrerPolicy="strict-origin-when-cross-origin"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        </div>
      )}
      {videoId && !online && <p className="quiet">Videos need an internet connection. The cues above work offline.</p>}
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
