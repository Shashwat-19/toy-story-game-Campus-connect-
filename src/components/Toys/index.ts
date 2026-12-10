import type { CharacterId } from '../../data/characters';
import { chessKnight } from './chessKnight';
import { kaleidoscope } from './kaleidoscope';
import { kite } from './kite';
import { paperRocket } from './paperRocket';
import { rubberDuck } from './rubberDuck';
import { spinningTop } from './spinningTop';
import { teddy } from './teddy';
import { tinSoldier } from './tinSoldier';

const ART: Record<CharacterId, string> = {
  'tin-soldier': tinSoldier,
  'paper-rocket': paperRocket,
  kite,
  teddy,
  'chess-knight': chessKnight,
  'rubber-duck': rubberDuck,
  kaleidoscope,
  'spinning-top': spinningTop,
};

export function toySvg(id: CharacterId): string {
  const art = ART[id];
  if (!art) throw new Error(`No art for character: ${String(id)}`);
  return art;
}

const cache = new Map<CharacterId, string>();

/** Data URL usable by <img> and by the canvas renderer. */
export function toyDataUrl(id: CharacterId): string {
  let url = cache.get(id);
  if (!url) {
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(toySvg(id))}`;
    cache.set(id, url);
  }
  return url;
}
