import { THEMES, type Theme } from '../game/secrets';

/* Works out every colour a theme needs from its three, so that text stays readable in all of them. */

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const hex = (c: Rgb): string => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a: string, b: string, part: number): string => {
  const [x, y] = [rgb(a), rgb(b)];
  return hex(x.map((v, i) => v + (y[i]! - v) * part) as Rgb);
};
const light = (c: string): number => rgb(c).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
export const contrast = (a: string, b: string): number => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};
/** Moves a colour towards another until it can be read against everything in `on`. */
function until(from: string, to: string, on: string[], ratio: number): string {
  for (let part = 0; part < 1; part += 0.04) {
    const c = mix(from, to, part);
    if (on.every((o) => contrast(c, o) >= ratio)) return c;
  }
  return to;
}

const ORANGE = { top: '#FFA05C', bottom: '#F77B2A', line: '#FF8A3D', words: '#FFB07A', text: '#1A0F06' };
const CYAN = { top: '#7FDCF7', bottom: '#4CC9F0', line: '#4CC9F0', words: '#8FDDF6', text: '#04161C' };

export function themeVars(t: Theme): Record<string, string> {
  const rest = t.coolRest ? CYAN : ORANGE;
  const page = t.light ? '#FFFFFF' : '#2A3037';
  const far = t.light ? '#000000' : '#FFFFFF';
  // Large buttons keep the theme's own colours. Anything with smaller words on it uses a safer pair.
  const away = t.text === '#FFFFFF' ? '#000000' : '#FFFFFF';
  const fill = until(t.bottom, away, [t.text], 4.6);
  const fillTop = until(t.top, away, [t.text], 4.6);
  return {
    '--theme-top': t.top, '--theme-bottom': t.bottom, '--on-theme': t.text,
    '--fill': fill, '--fill-top': fillTop, '--shade': `${t.top}8c`,
    // For words and thin lines on the page.
    '--link': until(t.light ? t.bottom : mix(t.top, '#FFFFFF', 0.35), far, [page], 4.6),
    '--blue': until(t.top, far, [page], 3.1),
    '--bar-end': t.light ? t.top : mix(t.top, '#FFFFFF', 0.5),
    '--done': until(mix(t.bottom, '#0B0C0E', t.light ? 0 : 0.45), '#000000', ['#FFFFFF'], 4.6),
    '--ink': until(t.bottom, '#000000', ['#FFFFFF'], 5),
    '--rest-top': rest.top, '--rest-bottom': rest.bottom, '--rest-line': t.light ? '#B8500F' : rest.line,
    '--rest-words': t.light ? '#9A4109' : rest.words, '--on-rest': rest.text, '--rest-ring': rest.line,
    '--glow': t.glow, '--glow-mid': t.light ? '#F4F6FA' : mix(t.glow, '#0B0C0E', 0.6), '--ground': t.light ? '#E9EDF4' : '#0B0C0E',
    // Drawings: three flat tones.
    '--art-1': t.light ? mix(t.bottom, '#000000', 0.35) : mix(t.bottom, '#0B0C0E', 0.42), '--art-2': t.top, '--art-3': mix(t.top, '#FFFFFF', 0.62),
  };
}

/** The colours most often used, slightly faded like an old photo. */
export function faded(looks: readonly (string | undefined)[], into: Theme): Theme {
  const count = new Map<string, number>();
  for (const id of looks) if (id && id !== into.id) count.set(id, (count.get(id) ?? 0) + 1);
  const most = [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
  const from = THEMES.find((t) => t.id === most && !t.light) ?? THEMES[0]!;
  const old = (c: string) => mix(c, '#8A8378', 0.38);
  return { ...into, top: old(from.top), bottom: mix(old(from.bottom), '#000000', 0.1), glow: mix(from.glow, '#3A3631', 0.4), text: from.text, coolRest: from.coolRest };
}

export const themeOf = (id: string): Theme => THEMES.find((t) => t.id === id) ?? THEMES[0]!;

export function paint(theme: Theme): void {
  const root = document.documentElement;
  for (const [name, value] of Object.entries(themeVars(theme))) root.style.setProperty(name, value);
  root.toggleAttribute('data-light', theme.light === true);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.light ? theme.glow : '#0B0C0E');
}
