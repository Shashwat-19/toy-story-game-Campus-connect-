import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../../src/data/characters';

describe('firestore.rules character map', () => {
  const rules = readFileSync('firestore.rules', 'utf8');
  const entries = [...rules.matchAll(/'([a-z-]+)': \{'name': '([^']+)', 'title': '([^']+)', 'traits': \['([^']+)', '([^']+)', '([^']+)'\]\}/g)].map(
    (m) => ({ id: m[1], name: m[2], title: m[3], traits: [m[4], m[5], m[6]] }),
  );

  it('matches src/data/characters.ts exactly', () => {
    expect(entries).toEqual(CHARACTERS.map((c) => ({ id: c.id, name: c.name, title: c.title, traits: [...c.traits] })));
  });
});
