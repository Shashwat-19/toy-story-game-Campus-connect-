import { INK, S, face, gloss, linear, radial, svg, shadow } from './style';

const PETALS = ['#7cc6f2', '#ffd24a', '#a8e0b5', '#e8483b', '#f7a8cf', '#9b8ac4'];
const rosette = (cx: number, cy: number) =>
  PETALS.map(
    (c, i) =>
      `<ellipse cx="${cx}" cy="${cy - 20}" rx="10" ry="20" fill="${c}" transform="rotate(${i * 60} ${cx} ${cy})" stroke="${INK}" stroke-width="2.5"/>`,
  ).join('') + `<circle cx="${cx}" cy="${cy}" r="9" fill="#ffd24a" stroke="${INK}" stroke-width="3"/>`;

export const kaleidoscope = svg(
  linear('kd-tube', '#fbc3de', '#d65fa0') + linear('kd-gold', '#ffe38a', '#d4a531') + radial('kd-lens', '#fffdf6', '#f1dfc4'),
  shadow(120, 272, 92) +
    `<g transform="rotate(-12 120 160)">` +
    // eyepiece
    `<rect x="10" y="138" width="30" height="44" rx="10" fill="url(#kd-gold)" ${S}/>` +
    // tube with gold bands
    `<rect x="30" y="122" width="140" height="76" rx="24" fill="url(#kd-tube)" ${S}/>` +
    `<rect x="54" y="122" width="12" height="76" fill="url(#kd-gold)" stroke="${INK}" stroke-width="3"/>` +
    gloss('M76 134 L150 134') +
    face(110, 156, 0.8) +
    // lens end with rosette
    `<circle cx="178" cy="160" r="48" fill="url(#kd-lens)" ${S}/>` +
    rosette(178, 160) +
    `</g>`,
);
