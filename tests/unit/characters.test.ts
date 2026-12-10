import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHARACTERS, getCharacter } from '../../src/data/characters';
import { toySvg, toyDataUrl } from '../../src/components/Toys';

const ROSTER: [string, string, string, [string, string, string]][] = [
  ['tin-soldier', 'Tin Soldier', 'The Natural Leader', ['Leadership', 'Loyalty', 'Responsibility']],
  ['paper-rocket', 'Paper Rocket', 'The Fearless Explorer', ['Courage', 'Ambition', 'Innovation']],
  ['kite', 'Kite', 'The Bold Adventurer', ['Confidence', 'Energy', 'Independence']],
  ['teddy', 'Teddy Bear', 'The Gentle Overthinker', ['Empathy', 'Thoughtfulness', 'Curiosity']],
  ['chess-knight', 'Chess Knight', 'The Strategic Thinker', ['Logic', 'Wit', 'Strategy']],
  ['rubber-duck', 'Rubber Duck', 'The Loyal Companion', ['Trust', 'Friendship', 'Reliability']],
  ['kaleidoscope', 'Kaleidoscope', 'The Curious Dreamer', ['Wonder', 'Imagination', 'Optimism']],
  ['spinning-top', 'Spinning Top', 'The Independent Spirit', ['Resilience', 'Confidence', 'Adaptability']],
];

describe('characters', () => {
  it('matches the roster table in order', () => {
    expect(CHARACTERS.map((c) => [c.id, c.name, c.title, c.traits])).toEqual(ROSTER);
  });

  it('has a warm description of at most two sentences for each', () => {
    for (const c of CHARACTERS) {
      expect(c.description.length).toBeGreaterThan(20);
      const sentences = c.description.match(/[.!?](\s|$)/g) ?? [];
      expect(sentences.length, c.id).toBeLessThanOrEqual(2);
    }
  });

  it('getCharacter throws for an unknown id', () => {
    expect(getCharacter('kite').name).toBe('Kite');
    expect(() => getCharacter('nope' as never)).toThrow();
  });
});

describe('toy art', () => {
  it('gives every character an SVG with a viewBox and intrinsic size', () => {
    for (const c of CHARACTERS) {
      const svg = toySvg(c.id);
      expect(svg.startsWith('<svg'), c.id).toBe(true);
      expect(svg).toMatch(/viewBox="0 0 240 300"/);
      expect(svg).toMatch(/width="240" height="300"/);
      expect(toyDataUrl(c.id).startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
    }
  });

  it('draws each toy differently', () => {
    const all = new Set(CHARACTERS.map((c) => toySvg(c.id)));
    expect(all.size).toBe(8);
  });
});

describe('original IP', () => {
  const banned = /toy ?story|pixar|disney|woody|buzz|lightyear|andy'?s room|bo ?peep|zurg|lotso|jessie|slinky/i;
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else files.push(p);
    }
  };
  walk('src');
  files.push('index.html');

  it('has no references to existing franchises in src or index.html', () => {
    const hits = files.filter((f) => banned.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
});
