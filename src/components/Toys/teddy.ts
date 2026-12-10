import { INK, S, face, gloss, radial, svg, shadow } from './style';

export const teddy = svg(
  radial('td-fur', '#e3b07a', '#a8703e') + radial('td-cream', '#fffaf0', '#f2dcbc'),
  shadow(120, 284, 74) +
    // legs with paw pads
    `<ellipse cx="82" cy="256" rx="28" ry="24" fill="url(#td-fur)" ${S}/>` +
    `<ellipse cx="158" cy="256" rx="28" ry="24" fill="url(#td-fur)" ${S}/>` +
    `<ellipse cx="78" cy="260" rx="13" ry="11" fill="url(#td-cream)"/>` +
    `<ellipse cx="162" cy="260" rx="13" ry="11" fill="url(#td-cream)"/>` +
    // body and belly
    `<ellipse cx="120" cy="206" rx="56" ry="58" fill="url(#td-fur)" ${S}/>` +
    `<ellipse cx="120" cy="214" rx="32" ry="36" fill="url(#td-cream)"/>` +
    // arms
    `<ellipse cx="62" cy="196" rx="18" ry="32" transform="rotate(25 62 196)" fill="url(#td-fur)" ${S}/>` +
    `<ellipse cx="178" cy="196" rx="18" ry="32" transform="rotate(-25 178 196)" fill="url(#td-fur)" ${S}/>` +
    // ears
    `<circle cx="74" cy="56" r="24" fill="url(#td-fur)" ${S}/>` +
    `<circle cx="166" cy="56" r="24" fill="url(#td-fur)" ${S}/>` +
    `<circle cx="74" cy="56" r="11" fill="#f4b8a0"/>` +
    `<circle cx="166" cy="56" r="11" fill="#f4b8a0"/>` +
    // head and muzzle
    `<circle cx="120" cy="98" r="56" fill="url(#td-fur)" ${S}/>` +
    gloss('M84 72 Q92 58 106 54') +
    `<ellipse cx="120" cy="124" rx="26" ry="19" fill="url(#td-cream)" ${S}/>` +
    face(120, 92, 0.95, false) +
    `<ellipse cx="120" cy="116" rx="8" ry="6" fill="${INK}"/>` +
    `<path d="M120 122 L120 128 M110 128 Q120 136 130 128" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
);
