/**
 * Shared drawing style for every toy: one ink colour, one stroke weight,
 * the same face construction and soft gradients on a cream/warm palette.
 * Toys are SVG strings so the same source feeds <img> tags and the canvas.
 */

export const INK = '#5b3a29';
export const SW = 6;
export const W = 240;
export const H = 300;

const stroke = `stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"`;
export const S = stroke;

export function linear(id: string, top: string, bottom: string, horizontal = false): string {
  const dir = horizontal ? 'x1="0" y1="0" x2="1" y2="0"' : 'x1="0" y1="0" x2="0" y2="1"';
  return `<linearGradient id="${id}" ${dir}><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
}

export function radial(id: string, inner: string, outer: string): string {
  return `<radialGradient id="${id}" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="${inner}"/><stop offset="1" stop-color="${outer}"/></radialGradient>`;
}

/** Friendly face: two glossy eyes, pink cheeks, a small smile. (x, y) is the centre between the eyes. */
export function face(x: number, y: number, s = 1, mouth = true): string {
  const ex = 17 * s;
  const eye = (cx: number) =>
    `<ellipse cx="${cx}" cy="${y}" rx="${6.5 * s}" ry="${8.5 * s}" fill="${INK}"/>` +
    `<circle cx="${cx + 2 * s}" cy="${y - 3 * s}" r="${2.4 * s}" fill="#fff"/>`;
  const cheek = (cx: number) =>
    `<ellipse cx="${cx}" cy="${y + 13 * s}" rx="${7 * s}" ry="${4.5 * s}" fill="#f4978e" opacity="0.7"/>`;
  const smile = `<path d="M ${x - 9 * s} ${y + 12 * s} Q ${x} ${y + 21 * s} ${x + 9 * s} ${y + 12 * s}" fill="none" stroke="${INK}" stroke-width="${4 * s}" stroke-linecap="round"/>`;
  return eye(x - ex) + eye(x + ex) + cheek(x - ex - 9 * s) + cheek(x + ex + 9 * s) + (mouth ? smile : '');
}

/** Soft contact shadow under a toy. */
export function shadow(cx = 120, y = 284, rx = 70): string {
  return `<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="10" fill="${INK}" opacity="0.14"/>`;
}

/** Glossy highlight stripe used on rounded bodies. */
export function gloss(d: string): string {
  return `<path d="${d}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.55"/>`;
}

/**
 * Moulded-plastic depth: a soft specular rim lit from the top left, computed from the toy's own
 * silhouette, plus a soft shade on the far side, so every toy reads as a rounded 3D object rather than a flat sticker.
 */
export const PLASTIC_FILTER =
  `<filter id="plastic" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">` +
  `<feGaussianBlur in="SourceAlpha" stdDeviation="6" result="blur"/>` +
  `<feSpecularLighting in="blur" surfaceScale="5" specularConstant="1" specularExponent="38" lighting-color="#ffffff" result="spec">` +
  `<feDistantLight azimuth="225" elevation="38"/></feSpecularLighting>` +
  `<feComposite in="spec" in2="SourceAlpha" operator="in" result="rim"/>` +
  `<feComposite in="SourceGraphic" in2="rim" operator="arithmetic" k1="0" k2="1" k3="0.85" k4="0" result="lit"/>` +
  // turned-away side: a soft inner shadow along the lower-right edges
  `<feOffset in="blur" dx="-10" dy="-12" result="shifted"/>` +
  `<feComposite in="SourceAlpha" in2="shifted" operator="out" result="edge"/>` +
  `<feGaussianBlur in="edge" stdDeviation="5" result="edgeSoft"/>` +
  `<feFlood flood-color="#5b3a29" flood-opacity="0.26"/>` +
  `<feComposite in2="edgeSoft" operator="in" result="shade"/>` +
  `<feComposite in="shade" in2="SourceAlpha" operator="in" result="shadeIn"/>` +
  `<feMerge><feMergeNode in="lit"/><feMergeNode in="shadeIn"/></feMerge>` +
  `</filter>`;

export function svg(defs: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}${PLASTIC_FILTER}</defs><g filter="url(#plastic)">${body}</g></svg>`;
}
