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

export function svg(defs: string, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs>${body}</svg>`;
}
