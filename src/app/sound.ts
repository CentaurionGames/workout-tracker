let audio: AudioContext | null = null;

/** Browsers only allow sound after a tap, so call this from one. */
export function prepareSound(): void {
  audio ??= new AudioContext();
  if (audio.state !== 'running') void audio.resume();
}

export function playRestOver(): void {
  if (!audio) return;
  [0, 0.18].forEach((delay, i) => {
    const at = audio!.currentTime + delay;
    const tone = audio!.createOscillator();
    const gain = audio!.createGain();
    tone.frequency.value = i ? 880 : 660;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
    tone.connect(gain).connect(audio!.destination);
    tone.start(at);
    tone.stop(at + 0.4);
  });
}

/** One soft, low note: settle into the stretch now. */
export const playStretchStart = (): void => tone(440, 0.6, 0.2);

/** One short tone. */
function tone(hz: number, seconds: number, loud: number, type: OscillatorType = 'sine', delay = 0): void {
  if (!audio) return;
  const at = audio.currentTime + delay;
  const voice = audio.createOscillator();
  const gain = audio.createGain();
  voice.type = type;
  voice.frequency.setValueAtTime(hz, at);
  gain.gain.setValueAtTime(loud, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  voice.connect(gain).connect(audio.destination);
  voice.start(at);
  voice.stop(at + seconds);
}

export function playClick(kind: string): void {
  if (kind === 'click') tone(1400, 0.03, 0.12, 'triangle');
  else if (kind === 'lock') { tone(320, 0.05, 0.22, 'square'); tone(2100, 0.025, 0.06, 'square', 0.035); }
  else if (kind === 'ratchet') { tone(190, 0.06, 0.3, 'triangle'); tone(560, 0.03, 0.12, 'triangle', 0.02); }
}

/** A bell, on a scale where any notes sound right together. */
export function ring(note: number): void {
  prepareSound();
  const hz = 392 * 2 ** ([0, 2, 4, 7, 9][note % 5]! / 12 + Math.floor(note / 5));
  tone(hz, 1.6, 0.2);
  tone(hz * 2.76, 0.7, 0.05);
}
