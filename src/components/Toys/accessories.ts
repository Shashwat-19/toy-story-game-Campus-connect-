/**
 * Toy-selfie accessories: one per toy, drawn in the same style as the toys (ink outline, soft
 * gradients, plastic rim light). Each carries the geometry faceAnchor.placeAccessory needs.
 */
import type { CharacterId } from '../../data/characters';
import type { AccessoryGeometry } from '../../vision/faceAnchor';
import { INK, PLASTIC_FILTER, S, gloss, linear, radial } from './style';

export interface Accessory extends AccessoryGeometry {
  /** Spoken/visible name, e.g. for the camera screen. */
  label: string;
  svg: string;
}

function art(w: number, h: number, defs: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${defs}${PLASTIC_FILTER}</defs><g filter="url(#plastic)">${body}</g></svg>`;
}

const teddyEars: Accessory = {
  label: 'Teddy ears',
  anchor: 'head',
  width: 320,
  height: 140,
  ax: 160,
  ay: 132,
  scale: 1.35,
  svg: art(
    320,
    140,
    radial('ac-fur', '#e3b07a', '#a8703e'),
    `<circle cx="62" cy="78" r="52" fill="url(#ac-fur)" ${S}/>` +
      `<circle cx="258" cy="78" r="52" fill="url(#ac-fur)" ${S}/>` +
      `<circle cx="66" cy="82" r="26" fill="#f4b8a0"/>` +
      `<circle cx="254" cy="82" r="26" fill="#f4b8a0"/>` +
      gloss('M30 60 Q40 38 62 32') +
      gloss('M226 60 Q236 38 258 32'),
  ),
};

const shako: Accessory = {
  label: 'Soldier’s hat',
  anchor: 'head',
  width: 200,
  height: 230,
  ax: 100,
  ay: 204,
  scale: 0.85,
  svg: art(
    200,
    230,
    linear('ac-navy', '#4a4f8c', '#262a57') + radial('ac-plume', '#ff8a7a', '#c9362b') + linear('ac-gold', '#ffe27a', '#d4a531'),
    `<ellipse cx="100" cy="30" rx="17" ry="26" fill="url(#ac-plume)" ${S}/>` +
      `<path d="M40 196 L48 60 Q100 46 152 60 L160 196 Z" fill="url(#ac-navy)" ${S}/>` +
      `<rect x="44" y="166" width="112" height="20" fill="url(#ac-gold)" ${S}/>` +
      `<circle cx="100" cy="108" r="18" fill="url(#ac-gold)" ${S}/>` +
      `<path d="M100 97 L104 105 L112 106 L106 112 L108 120 L100 116 L92 120 L94 112 L88 106 L96 105 Z" fill="#fff6e5"/>` +
      `<ellipse cx="100" cy="204" rx="74" ry="15" fill="${INK}"/>` +
      gloss('M62 80 L58 150'),
  ),
};

const noseCone: Accessory = {
  label: 'Rocket nose cone',
  anchor: 'head',
  width: 200,
  height: 230,
  ax: 100,
  ay: 206,
  scale: 0.85,
  svg: art(
    200,
    230,
    linear('ac-red', '#ff7a6b', '#c9362b') + linear('ac-paper', '#fffdf6', '#efe1c8') + radial('ac-glass', '#d6f1ff', '#5aa9df') + linear('ac-fin', '#ffe27a', '#f2a93b'),
    `<path d="M22 206 L40 150 L58 206 Z" fill="url(#ac-fin)" ${S}/>` +
      `<path d="M178 206 L160 150 L142 206 Z" fill="url(#ac-fin)" ${S}/>` +
      `<path d="M100 12 Q152 104 164 206 L36 206 Q48 104 100 12 Z" fill="url(#ac-paper)" ${S}/>` +
      `<path d="M100 12 Q128 60 140 96 Q100 84 60 96 Q72 60 100 12 Z" fill="url(#ac-red)" ${S}/>` +
      `<circle cx="100" cy="146" r="22" fill="url(#ac-glass)" ${S}/>` +
      `<path d="M100 96 L100 124 M100 168 L100 204" stroke="${INK}" stroke-width="3" opacity="0.35"/>` +
      gloss('M82 56 Q74 76 70 92'),
  ),
};

const kiteBand: Accessory = {
  label: 'Kite headband',
  anchor: 'head',
  width: 260,
  height: 240,
  ax: 130,
  ay: 224,
  scale: 1.0,
  svg: art(
    260,
    240,
    '',
    `<path d="M130 168 L130 214" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` +
      `<path d="M188 120 Q220 140 206 170 Q196 192 226 206" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M204 166 L218 156 L214 174 Z M212 194 L228 186 L224 204 Z" fill="#e8483b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M130 10 L130 88 L72 88 Z" fill="#7cc6f2"/>` +
      `<path d="M130 10 L188 88 L130 88 Z" fill="#ffd24a"/>` +
      `<path d="M72 88 L130 88 L130 166 Z" fill="#f47a6b"/>` +
      `<path d="M130 88 L188 88 L130 166 Z" fill="#a8e0b5"/>` +
      `<path d="M130 10 L188 88 L130 166 L72 88 Z" fill="none" ${S}/>` +
      `<path d="M130 10 L130 166 M72 88 L188 88" stroke="${INK}" stroke-width="4"/>` +
      `<path d="M20 232 Q130 176 240 232" fill="none" stroke="${INK}" stroke-width="18" stroke-linecap="round"/>` +
      `<path d="M20 232 Q130 176 240 232" fill="none" stroke="#ffd24a" stroke-width="9" stroke-linecap="round"/>`,
  ),
};

const knightCrown: Accessory = {
  label: 'Knight’s crown',
  anchor: 'head',
  width: 240,
  height: 180,
  ax: 120,
  ay: 166,
  scale: 1.0,
  svg: art(
    240,
    180,
    linear('ac-crown', '#ffe9a8', '#d4a531') + radial('ac-gem', '#c9b6ff', '#6a4fb3'),
    `<path d="M120 60 Q100 20 124 6 Q118 30 140 40 Q128 46 120 60 Z" fill="url(#ac-gem)" ${S}/>` +
      `<path d="M22 166 L30 70 L74 112 L120 50 L166 112 L210 70 L218 166 Z" fill="url(#ac-crown)" ${S}/>` +
      `<rect x="22" y="138" width="196" height="28" rx="6" fill="url(#ac-crown)" ${S}/>` +
      `<circle cx="70" cy="152" r="9" fill="url(#ac-gem)" stroke="${INK}" stroke-width="3"/>` +
      `<circle cx="120" cy="152" r="11" fill="#e8483b" stroke="${INK}" stroke-width="3"/>` +
      `<circle cx="170" cy="152" r="9" fill="url(#ac-gem)" stroke="${INK}" stroke-width="3"/>` +
      `<circle cx="30" cy="66" r="9" fill="url(#ac-crown)" ${S}/>` +
      `<circle cx="210" cy="66" r="9" fill="url(#ac-crown)" ${S}/>` +
      gloss('M50 128 L56 96'),
  ),
};

const duckHat: Accessory = {
  label: 'Duck buddy',
  anchor: 'head',
  width: 210,
  height: 180,
  ax: 112,
  ay: 168,
  scale: 0.72,
  svg: art(
    210,
    180,
    radial('ac-duck', '#fff3a0', '#f5c518') + linear('ac-beak', '#ffb15c', '#e8742a'),
    `<path d="M30 130 Q30 92 74 96 Q120 60 180 92 Q206 104 196 132 Q186 170 110 170 Q40 170 30 130 Z" fill="url(#ac-duck)" ${S}/>` +
      `<circle cx="70" cy="66" r="40" fill="url(#ac-duck)" ${S}/>` +
      `<path d="M30 66 Q8 62 6 74 Q16 86 36 80 Z" fill="url(#ac-beak)" ${S}/>` +
      `<ellipse cx="62" cy="58" rx="6" ry="8" fill="${INK}"/><circle cx="64" cy="55" r="2.4" fill="#fff"/>` +
      `<ellipse cx="54" cy="78" rx="7" ry="4.5" fill="#f4978e" opacity="0.7"/>` +
      `<path d="M110 118 Q140 104 160 124 Q140 140 110 132" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` +
      gloss('M48 44 Q58 34 72 32'),
  ),
};

const kaleidoGlasses: Accessory = {
  label: 'Kaleido-glasses',
  anchor: 'eyes',
  width: 320,
  height: 130,
  ax: 160,
  ay: 66,
  scale: 1.12,
  svg: art(
    320,
    130,
    linear('ac-frame', '#f7a8d8', '#d45aa6'),
    [85, 235]
      .map(
        (cx) =>
          `<g opacity="0.5">` +
          ['#e8483b', '#ffd24a', '#a8e0b5', '#7cc6f2', '#b89cf0', '#f7a8d8']
            .map((c, i) => `<ellipse cx="${cx}" cy="${66 - 22}" rx="12" ry="22" fill="${c}" transform="rotate(${i * 60} ${cx} 66)"/>`)
            .join('') +
          `</g>` +
          `<circle cx="${cx}" cy="66" r="52" fill="rgba(255,255,255,0.12)" stroke="url(#ac-frame)" stroke-width="14"/>` +
          `<circle cx="${cx}" cy="66" r="59" fill="none" stroke="${INK}" stroke-width="5"/>` +
          `<circle cx="${cx}" cy="66" r="45" fill="none" stroke="${INK}" stroke-width="4"/>`,
      )
      .join('') +
      `<path d="M137 60 Q160 46 183 60" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>` +
      `<path d="M137 60 Q160 46 183 60" fill="none" stroke="url(#ac-frame)" stroke-width="6" stroke-linecap="round"/>` +
      `<path d="M28 56 L8 48 M292 56 L312 48" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`,
  ),
};

const propellerCap: Accessory = {
  label: 'Propeller cap',
  anchor: 'head',
  width: 260,
  height: 200,
  ax: 130,
  ay: 190,
  scale: 1.05,
  svg: art(
    260,
    200,
    linear('ac-mint', '#c6f0d2', '#56b882') + linear('ac-blade', '#ff8a7a', '#e8483b') + linear('ac-blade2', '#ffe27a', '#f5b51a'),
    `<rect x="126" y="40" width="8" height="46" fill="#c08a4e" ${S}/>` +
      `<ellipse cx="96" cy="38" rx="38" ry="11" fill="url(#ac-blade)" ${S}/>` +
      `<ellipse cx="164" cy="38" rx="38" ry="11" fill="url(#ac-blade2)" ${S}/>` +
      `<circle cx="130" cy="38" r="9" fill="#c08a4e" ${S}/>` +
      `<path d="M28 186 Q28 84 130 84 Q232 84 232 186 Z" fill="url(#ac-mint)" ${S}/>` +
      `<path d="M44 150 Q130 120 216 150" fill="none" stroke="#e8483b" stroke-width="12"/>` +
      `<path d="M38 172 Q130 144 222 172" fill="none" stroke="#ffd24a" stroke-width="10"/>` +
      `<path d="M28 186 Q28 84 130 84 Q232 84 232 186 Z" fill="none" ${S}/>` +
      `<rect x="16" y="178" width="228" height="16" rx="8" fill="#56b882" ${S}/>` +
      gloss('M66 128 Q84 102 110 96'),
  ),
};

const ACCESSORIES: Record<CharacterId, Accessory> = {
  'tin-soldier': shako,
  'paper-rocket': noseCone,
  kite: kiteBand,
  teddy: teddyEars,
  'chess-knight': knightCrown,
  'rubber-duck': duckHat,
  kaleidoscope: kaleidoGlasses,
  'spinning-top': propellerCap,
};

export function getAccessory(id: CharacterId): Accessory {
  const a = ACCESSORIES[id];
  if (!a) throw new Error(`No accessory for character: ${String(id)}`);
  return a;
}

export function accessoryDataUrl(id: CharacterId): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(getAccessory(id).svg)}`;
}
