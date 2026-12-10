/**
 * CRC-32 (IEEE 802.3) over UTF-8 bytes. Firestore rules compute the same value
 * with hashing.crc32(cardId), so rarity can be checked server-side.
 */
const TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(input: string): number {
  const bytes = new TextEncoder().encode(input);
  let crc = 0xffffffff;
  for (const b of bytes) crc = TABLE[(crc ^ b) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export type Rarity = 'common' | 'rare' | 'legendary';
export const RARITIES: readonly Rarity[] = ['common', 'rare', 'legendary'];

/** 70% common, 25% rare, 5% legendary, decided by the card id alone. */
export function rarityFor(cardId: string): Rarity {
  const n = crc32(cardId) % 100;
  if (n < 70) return 'common';
  if (n < 95) return 'rare';
  return 'legendary';
}
