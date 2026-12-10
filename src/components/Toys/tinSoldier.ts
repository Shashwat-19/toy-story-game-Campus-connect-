import { INK, S, face, gloss, linear, radial, shadow, svg } from './style';

export const tinSoldier = svg(
  linear('ts-coat', '#f47a6b', '#c9362b') +
    linear('ts-legs', '#6a7bb0', '#46548a') +
    linear('ts-hat', '#5d5a80', '#3a3858') +
    radial('ts-skin', '#fff8ea', '#f3d2a6') +
    linear('ts-gold', '#ffe38a', '#d4a531'),
  shadow(120, 284, 62) +
    // legs and boots
    `<rect x="92" y="216" width="24" height="62" rx="10" fill="url(#ts-legs)" ${S}/>` +
    `<rect x="124" y="216" width="24" height="62" rx="10" fill="url(#ts-legs)" ${S}/>` +
    `<rect x="88" y="262" width="30" height="18" rx="8" fill="${INK}"/>` +
    `<rect x="122" y="262" width="30" height="18" rx="8" fill="${INK}"/>` +
    // arms
    `<rect x="58" y="156" width="24" height="62" rx="12" fill="url(#ts-coat)" ${S}/>` +
    `<rect x="158" y="156" width="24" height="62" rx="12" fill="url(#ts-coat)" ${S}/>` +
    `<circle cx="70" cy="222" r="11" fill="url(#ts-skin)" ${S}/>` +
    `<circle cx="170" cy="222" r="11" fill="url(#ts-skin)" ${S}/>` +
    // coat with cross belts and gold buttons
    `<rect x="76" y="146" width="88" height="86" rx="20" fill="url(#ts-coat)" ${S}/>` +
    `<path d="M84 156 L156 222 M156 156 L84 222" stroke="#fff6e5" stroke-width="9" stroke-linecap="round"/>` +
    `<circle cx="120" cy="189" r="7" fill="url(#ts-gold)" stroke="${INK}" stroke-width="3"/>` +
    `<circle cx="120" cy="214" r="5" fill="url(#ts-gold)" stroke="${INK}" stroke-width="3"/>` +
    `<rect x="94" y="140" width="52" height="12" rx="6" fill="url(#ts-gold)" ${S}/>` +
    // head
    `<circle cx="120" cy="112" r="34" fill="url(#ts-skin)" ${S}/>` +
    face(120, 112, 0.85) +
    // tall hat with gold band, chin strap and plume
    `<ellipse cx="120" cy="22" rx="12" ry="16" fill="#e8483b" ${S}/>` +
    `<rect x="90" y="30" width="60" height="64" rx="14" fill="url(#ts-hat)" ${S}/>` +
    `<rect x="86" y="80" width="68" height="14" rx="7" fill="url(#ts-gold)" ${S}/>` +
    gloss('M100 42 L100 66'),
);
