import { describe, expect, it } from 'vitest';
import { CRATE_ART, pinName, smallName } from '../src/game/art';
import { BADGES, BOSSES, CRATES, FACTS, SCOUTS } from '../src/game/secrets';

const files = import.meta.glob('../public/art/*.webp');
const kept = (name: string | undefined) => name !== undefined && `../public/art/${name}.webp` in files;

describe('pictures', () => {
  it('has a file for every small picture', () => {
    const ids = [...FACTS.map((f) => f.art), ...CRATE_ART, ...CRATES.flatMap((c) => c.art ?? []), ...Object.keys(SCOUTS).map((kg) => `scout-${kg}`), ...BOSSES.map((b) => `trophy-${b.id}`), 'trophy-you', 'dumbbell', 'goldbell', 'closed', 'open', 'arm'];
    expect(ids.filter((id) => !kept(smallName(id)))).toEqual([]);
  });
  it('has a different file for every badge, and one for a badge not known yet', () => {
    expect(BADGES.filter((b) => !kept(pinName(b.id)))).toEqual([]);
    expect(new Set([...BADGES.map((b) => pinName(b.id)), pinName('?')]).size).toBe(BADGES.length + 1);
    expect(kept(pinName('?'))).toBe(true);
  });
});
