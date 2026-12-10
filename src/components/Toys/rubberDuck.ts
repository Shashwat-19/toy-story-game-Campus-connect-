import { S, face, gloss, linear, radial, svg } from './style';

export const rubberDuck = svg(
  radial('rd-body', '#fff1a8', '#f5c518') +
    linear('rd-beak', '#ffb36b', '#f07b1f') +
    linear('rd-wing', '#ffe066', '#e9b10c') +
    linear('rd-water', '#d9f1fc', '#a9dcf5'),
  `<ellipse cx="124" cy="268" rx="104" ry="18" fill="url(#rd-water)"/>` +
    // body with tail
    `<path d="M40 196 C40 160 86 150 116 160 L168 160 C190 150 206 138 214 148 C224 174 218 222 190 246 C160 270 80 270 58 246 C46 232 40 214 40 196 Z" fill="url(#rd-body)" ${S}/>` +
    // wing
    `<path d="M120 196 C140 176 182 182 186 204 C170 226 136 226 120 196 Z" fill="url(#rd-wing)" ${S}/>` +
    // head
    `<circle cx="98" cy="114" r="50" fill="url(#rd-body)" ${S}/>` +
    gloss('M72 92 Q80 76 96 72') +
    // beak
    `<path d="M58 112 Q22 110 16 128 Q32 146 62 136 Z" fill="url(#rd-beak)" ${S}/>` +
    face(106, 108, 0.85, false) +
    `<path d="M28 128 Q42 132 56 128" fill="none" stroke="#5b3a29" stroke-width="3" stroke-linecap="round" opacity="0.6"/>`,
);
