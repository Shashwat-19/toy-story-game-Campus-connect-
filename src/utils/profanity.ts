/**
 * Small local name filter. It is a first line of defence only; admin moderation
 * is the backstop. Kept deliberately short to avoid blocking real names
 * (e.g. "Kshitij", "Scunthorpe", "Hancock").
 */

/** Matched only as whole words (after leetspeak normalisation). */
const WORDS = [
  'ass', 'asshole', 'bastard', 'bitch', 'bollocks', 'boob', 'boobs', 'cock', 'crap', 'cunt', 'dick', 'dildo',
  'fag', 'faggot', 'hoe', 'nazi', 'penis', 'piss', 'porn', 'prick', 'pussy', 'rape', 'rapist', 'retard',
  'sex', 'sexy', 'shit', 'slut', 'tits', 'twat', 'vagina', 'wank', 'whore',
  // Hindi / Hinglish
  'bhenchod', 'bsdk', 'chod', 'chu', 'gaand', 'gand', 'gandu', 'harami', 'jhatu', 'kamina', 'kutta', 'kutti',
  'lauda', 'lavda', 'lodu', 'lund', 'randi', 'saala', 'suar', 'tatte',
];

/** Matched anywhere, including inside longer words and across separators. */
const ROOTS = [
  'fuck', 'fuk', 'motherf', 'nigg', 'nigga', 'whore', 'chutiy', 'chotiy', 'chutya', 'madarchod', 'maderchod', 'behenchod',
  'bhenchod', 'bhosd', 'bhosad', 'lavde', 'laude', 'randwa',
];

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', $: 's', '!': 'i' };

const collapse = (s: string) => s.replace(/(.)\1+/g, '$1');
const wordSet = new Set(WORDS);
const roots = ROOTS.map(collapse);

function normalise(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[0134578@$!]/g, (c) => LEET[c] ?? c);
}

export function isProfane(input: string): boolean {
  const text = normalise(input);
  const tokens = text.split(/[^a-z]+/).filter(Boolean);
  if (tokens.some((t) => wordSet.has(t) || wordSet.has(collapse(t)))) return true;
  const joined = tokens.join('');
  if (wordSet.has(joined) || wordSet.has(collapse(joined))) return true;
  const squashed = collapse(joined);
  return roots.some((r) => squashed.includes(r));
}
