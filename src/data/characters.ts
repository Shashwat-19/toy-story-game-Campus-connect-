/**
 * The toy roster. Names, titles, traits, descriptions and art all come from
 * here, so the roster can change without touching any component.
 * NOTE: firestore.rules holds a copy of id → name/title/traits; a unit test
 * keeps the two in step.
 */

export const CHARACTER_IDS = [
  'tin-soldier',
  'paper-rocket',
  'kite',
  'teddy',
  'chess-knight',
  'rubber-duck',
  'kaleidoscope',
  'spinning-top',
] as const;

export type CharacterId = (typeof CHARACTER_IDS)[number];

export interface Character {
  id: CharacterId;
  name: string;
  title: string;
  traits: [string, string, string];
  description: string;
  /** Accent colour used on the card and in charts. */
  accent: string;
}

export const CHARACTERS: readonly Character[] = [
  {
    id: 'tin-soldier',
    name: 'Tin Soldier',
    title: 'The Natural Leader',
    traits: ['Leadership', 'Loyalty', 'Responsibility'],
    description:
      'When the toy box tips over, you are the one who stands up straight and gets everyone back in line. People follow you because you never leave a friend behind.',
    accent: '#e8483b',
  },
  {
    id: 'paper-rocket',
    name: 'Paper Rocket',
    title: 'The Fearless Explorer',
    traits: ['Courage', 'Ambition', 'Innovation'],
    description:
      'Folded from big ideas and a little bit of nerve, you aim for the ceiling and then the stars. Every launch teaches you how to fly a little higher.',
    accent: '#4a9fd8',
  },
  {
    id: 'kite',
    name: 'Kite',
    title: 'The Bold Adventurer',
    traits: ['Confidence', 'Energy', 'Independence'],
    description:
      'You catch the first breeze and go wherever it takes you, grinning all the way. Your energy lifts everyone who watches you soar.',
    accent: '#f2a93b',
  },
  {
    id: 'teddy',
    name: 'Teddy Bear',
    title: 'The Gentle Overthinker',
    traits: ['Empathy', 'Thoughtfulness', 'Curiosity'],
    description:
      'You notice how everyone is feeling and think about it long after the lights go out. Your soft heart and careful mind make you the friend everyone hugs first.',
    accent: '#b57a4a',
  },
  {
    id: 'chess-knight',
    name: 'Chess Knight',
    title: 'The Strategic Thinker',
    traits: ['Logic', 'Wit', 'Strategy'],
    description:
      'You see three moves ahead and always have a clever way around the board. A quiet smile usually means you have already found the winning path.',
    accent: '#6b5b95',
  },
  {
    id: 'rubber-duck',
    name: 'Rubber Duck',
    title: 'The Loyal Companion',
    traits: ['Trust', 'Friendship', 'Reliability'],
    description:
      'Calm waters or a stormy bath, you float right beside the people you love. Friends tell you everything because you always listen.',
    accent: '#f5c518',
  },
  {
    id: 'kaleidoscope',
    name: 'Kaleidoscope',
    title: 'The Curious Dreamer',
    traits: ['Wonder', 'Imagination', 'Optimism'],
    description:
      'You turn ordinary moments into a swirl of colour and possibility. Look through your eyes and the world always seems a little brighter.',
    accent: '#d65fa0',
  },
  {
    id: 'spinning-top',
    name: 'Spinning Top',
    title: 'The Independent Spirit',
    traits: ['Resilience', 'Confidence', 'Adaptability'],
    description:
      'Give you a twist and you keep your balance no matter how the floor tilts. You find your own rhythm and keep spinning long after others stop.',
    accent: '#3fa774',
  },
];

const byId = new Map<string, Character>(CHARACTERS.map((c) => [c.id, c]));

export function isCharacterId(value: unknown): value is CharacterId {
  return typeof value === 'string' && byId.has(value);
}

export function getCharacter(id: CharacterId): Character {
  const c = byId.get(id);
  if (!c) throw new Error(`Unknown character id: ${String(id)}`);
  return c;
}
