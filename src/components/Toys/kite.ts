import { INK, S, face, linear, radial, svg } from './style';

const C = { x: 120, y: 112 };
const tri = (a: string, b: string, fill: string) =>
  `<path d="M${C.x} ${C.y} L${a} L${b} Z" fill="${fill}"/>`;

export const kite = svg(
  linear('kt-a', '#bfe6fb', '#7cc6f2') +
    linear('kt-b', '#ffe68a', '#ffd24a') +
    linear('kt-c', '#f78c7f', '#e8483b') +
    linear('kt-d', '#cdf0d6', '#a8e0b5') +
    radial('kt-face', '#fffdf6', '#f5e6cc'),
  `<ellipse cx="150" cy="290" rx="40" ry="7" fill="${INK}" opacity="0.1"/>` +
    // tail with bows
    `<path d="M120 236 C100 252 150 262 128 280 C118 288 140 292 150 294" fill="none" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M108 250 L120 256 L108 262 Z M132 250 L120 256 L132 262 Z" fill="#e8483b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M122 272 L134 278 L122 284 Z M146 272 L134 278 L146 284 Z" fill="#7cc6f2" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    // four coloured panels
    tri('120 16', '36 112', 'url(#kt-a)') +
    tri('120 16', '204 112', 'url(#kt-b)') +
    tri('36 112', '120 238', 'url(#kt-c)') +
    tri('204 112', '120 238', 'url(#kt-d)') +
    `<path d="M120 16 L120 238 M36 112 L204 112" stroke="${INK}" stroke-width="3" opacity="0.45"/>` +
    `<path d="M120 16 L204 112 L120 238 L36 112 Z" fill="none" ${S}/>` +
    // face patch
    `<circle cx="120" cy="116" r="34" fill="url(#kt-face)" ${S}/>` +
    face(120, 110, 0.85),
);
