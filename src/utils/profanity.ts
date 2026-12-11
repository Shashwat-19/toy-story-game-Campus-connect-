/**
 * Small local name filter. It is a first line of defence only; admin moderation
 * is the backstop. Kept deliberately short to avoid blocking real names
 * (e.g. "Kshitij", "Scunthorpe", "Hancock").
 */

/** Matched only as whole words (after leetspeak normalisation). */
const WORDS = [
  'ass', 'asshole', 'bastard', 'bitch', 'bollocks', 'boob', 'boobs', 'cock', 'crap', 'cunt', 'dick', 'dildo',
  'fag', 'faggot', 'fuk', 'nazi', 'penis', 'piss', 'porn', 'prick', 'pussy', 'rape', 'rapist', 'retard',
  'sex', 'sexy', 'shit', 'slut', 'tits', 'twat', 'vagina', 'wank', 'whore',
  // Hindi / Hinglish
  'bhenchod', 'bsdk', 'chod', 'gaand', 'gand', 'gandu', 'harami', 'jhatu', 'kamina', 'kutta',
  'lauda', 'laude', 'lavda', 'lavde', 'lodu', 'randi', 'saala', 'suar', 'tatte',
  // Not listed although rude in some contexts, because they are also real names or
  // nicknames: chu, hoe, kutti, lund.
];

/** Matched inside a single word, or across a name spelt out letter by letter ("f u c k"). */
const ROOTS = [
  'fuck', 'motherf', 'nigg', 'nigga', 'whore', 'chutiy', 'chotiy', 'chutya', 'madarchod', 'maderchod', 'behenchod',
  'bhenchod', 'bhosd', 'bhosad', 'randwa',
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
  const hasRoot = (t: string) => roots.some((r) => collapse(t).includes(r));
  if (tokens.some(hasRoot)) return true;
  // Spelt out letter by letter ("f u c k", "F.U.C.K"): judge the letters as one word.
  // Never join real words, or "Raffu Khan" would read as "...fukhan".
  if (tokens.length > 1 && tokens.every((t) => t.length === 1)) {
    const joined = tokens.join('');
    return wordSet.has(joined) || wordSet.has(collapse(joined)) || hasRoot(joined);
  }
  return false;
}
