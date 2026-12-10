import { INK, S, face, gloss, linear, shadow, svg } from './style';

export const paperRocket = svg(
  linear('pr-paper', '#fffcf4', '#ecdcbf') +
    linear('pr-nose', '#f47a6b', '#c9362b') +
    linear('pr-fin', '#ffe27a', '#f2a93b') +
    linear('pr-flame', '#ffe27a', '#f47a3b') +
    linear('pr-glass', '#c9ecff', '#4a9fd8'),
  shadow(120, 288, 46) +
    // flame
    `<path d="M98 222 Q96 252 120 282 Q144 252 142 222 Z" fill="url(#pr-flame)" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` +
    `<path d="M110 226 Q110 246 120 262 Q130 246 130 226 Z" fill="#fff6c9"/>` +
    // fins
    `<path d="M84 168 L48 236 L88 224 Z" fill="url(#pr-fin)" ${S}/>` +
    `<path d="M156 168 L192 236 L152 224 Z" fill="url(#pr-fin)" ${S}/>` +
    // folded paper body
    `<path d="M120 24 C162 66 166 150 158 226 L82 226 C74 150 78 66 120 24 Z" fill="url(#pr-paper)" ${S}/>` +
    `<path d="M120 30 L120 224" stroke="${INK}" stroke-width="2" opacity="0.25"/>` +
    `<path d="M88 120 L120 136 L152 120" fill="none" stroke="${INK}" stroke-width="2" opacity="0.25"/>` +
    // red nose cap
    `<path d="M120 24 C138 42 148 58 153 78 Q120 88 87 78 C92 58 102 42 120 24 Z" fill="url(#pr-nose)" ${S}/>` +
    // porthole
    `<circle cx="120" cy="112" r="16" fill="url(#pr-glass)" ${S}/>` +
    gloss('M112 106 Q116 100 122 100') +
    face(120, 166, 0.85),
);
