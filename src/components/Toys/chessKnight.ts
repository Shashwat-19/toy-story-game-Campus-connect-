import { INK, S, linear, svg, shadow } from './style';

export const chessKnight = svg(
  linear('ck-ivory', '#fffaf0', '#e6cfa6') +
    linear('ck-base', '#f1dfc4', '#c9a878') +
    linear('ck-mane', '#9b8ac4', '#6b5b95'),
  shadow(120, 284, 72) +
    // base tiers
    `<rect x="52" y="246" width="136" height="32" rx="14" fill="url(#ck-base)" ${S}/>` +
    `<rect x="70" y="222" width="100" height="30" rx="12" fill="url(#ck-base)" ${S}/>` +
    // horse head
    `<path d="M88 224 C82 184 84 152 98 130 C88 110 90 80 106 60 L110 36 L128 56 C154 60 180 82 190 112 C196 128 190 142 174 144 C160 146 150 140 142 138 C138 156 152 186 162 224 Z" fill="url(#ck-ivory)" ${S}/>` +
    // mane
    `<path d="M104 70 q-16 10 -6 24 q-16 10 -6 26 q-16 10 -6 26 q-14 12 -4 26" fill="none" stroke="url(#ck-mane)" stroke-width="12" stroke-linecap="round"/>` +
    // face in profile: one glossy eye, cheek, nostril, smile
    `<ellipse cx="146" cy="92" rx="8" ry="10" fill="${INK}"/>` +
    `<circle cx="149" cy="88" r="3" fill="#fff"/>` +
    `<ellipse cx="160" cy="116" rx="8" ry="5" fill="#f4978e" opacity="0.7"/>` +
    `<circle cx="180" cy="118" r="3.5" fill="${INK}"/>` +
    `<path d="M166 132 Q174 138 184 132" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M112 44 L116 56" stroke="${INK}" stroke-width="3" opacity="0.4"/>`,
);
