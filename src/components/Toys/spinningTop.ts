import { INK, S, face, gloss, linear, svg } from './style';

const BODY =
  'M120 272 C100 240 52 206 36 170 C26 140 52 104 120 100 C188 104 214 140 204 170 C188 206 140 240 120 272 Z';

export const spinningTop = svg(
  linear('sp-body', '#c8f1d4', '#3fa774') + linear('sp-wood', '#ecbb84', '#b5793f') + `<clipPath id="sp-clip"><path d="${BODY}"/></clipPath>`,
  `<ellipse cx="120" cy="286" rx="30" ry="6" fill="${INK}" opacity="0.16"/>` +
    // motion lines
    `<path d="M18 148 q-10 22 0 44 M222 148 q10 22 0 44" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity="0.3"/>` +
    // handle
    `<rect x="108" y="36" width="24" height="70" rx="10" fill="url(#sp-wood)" ${S}/>` +
    `<circle cx="120" cy="34" r="14" fill="url(#sp-wood)" ${S}/>` +
    // body with stripes
    `<path d="${BODY}" fill="url(#sp-body)"/>` +
    `<g clip-path="url(#sp-clip)"><rect x="0" y="174" width="240" height="18" fill="#e8483b"/><rect x="0" y="204" width="240" height="12" fill="#ffd24a"/></g>` +
    `<path d="${BODY}" fill="none" ${S}/>` +
    gloss('M60 140 Q72 120 96 112') +
    face(120, 136, 0.9),
);
