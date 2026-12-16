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
