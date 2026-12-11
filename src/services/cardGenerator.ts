/**
 * Collectible card renderer, split into a pure layout step (unit-tested) and a
 * canvas drawing step. Rendering is deterministic: the same card data always
 * gives the same picture, so cards are re-rendered from Firestore metadata
 * instead of storing PNGs.
 */
import { getCharacter, type CharacterId } from '../data/characters';
import { CARD_THEMES, type Theme, type ThemeId } from '../data/cardThemes';
import { toyDataUrl } from '../components/Toys';
import { crc32, type Rarity } from '../utils/hash';

export const CARD_W = 1080;
export const CARD_H = 1350;
export const SAFE_AREA: Box = { x: 60, y: 60, w: 960, h: 1230 };
export const TAGLINE_SHORT = 'Every toy has a story.';

// Only the 600 face of Fredoka ships (Lighthouse: fewer render-path fonts).
const DISPLAY = '"Fredoka", "Noto Sans", system-ui, sans-serif';
const BODY = '"Nunito", "Noto Sans", system-ui, sans-serif';
const INK = '#5b3a29';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CardData {
  cardId: string;
  displayName: string;
  characterId: CharacterId;
  cardTheme: ThemeId;
  rarity: Rarity;
  eventName: string;
  eventYear: number;
}

type Align = 'left' | 'center' | 'right';
interface Named extends Box {
  id: string;
}
export interface TextBox extends Named {
  kind: 'text';
  text: string;
  font: string;
  size: number;
  minSize: number;
  maxSize: number;
  align: Align;
  colour: string;
}
export interface PillBox extends Named {
  kind: 'pill';
  text: string;
  font: string;
  size: number;
}
export interface BadgeBox extends Named {
  kind: 'badge';
  text: string;
  font: string;
  size: number;
  rarity: Rarity;
}
export interface ArtBox extends Named {
  kind: 'art';
}
export type LayoutBox = TextBox | PillBox | BadgeBox | ArtBox;

export interface Layout {
  width: number;
  height: number;
  theme: Theme;
  characterId: CharacterId;
  accent: string;
  /** Cream panel behind the name block (decoration, not a content box). */
  panel: Box;
  boxes: LayoutBox[];
  seed: number;
}

/** Returns the rendered width of text in a CSS font string. */
export type Measure = (text: string, font: string) => number;

const font = (weight: number, size: number, family: string) => `${weight} ${size}px ${family}`;

function graphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map((s) => s.segment);
  }
  return [...text];
}

/** Shrink-to-fit between maxSize and minSize, then ellipsis at minSize (never splitting a grapheme). */
export function fitText(
  text: string,
  width: number,
  maxSize: number,
  minSize: number,
  weight: number,
  family: string,
  measure: Measure,
): { text: string; size: number; font: string } {
  for (let size = maxSize; size >= minSize; size -= 2) {
    const f = font(weight, size, family);
    if (measure(text, f) <= width) return { text, size, font: f };
  }
  const f = font(weight, minSize, family);
  const parts = graphemes(text);
  for (let k = parts.length - 1; k > 0; k--) {
    const t = `${parts.slice(0, k).join('').trimEnd()}…`;
    if (measure(t, f) <= width) return { text: t, size: minSize, font: f };
  }
  return { text: '…', size: minSize, font: f };
}

const RARITY_LABEL: Record<Rarity, string> = { common: 'COMMON', rare: 'RARE', legendary: 'LEGENDARY' };

export function computeLayout(data: CardData, theme: Theme, measure: Measure): Layout {
  const character = getCharacter(data.characterId);
  const boxes: LayoutBox[] = [];

  const text = (
    id: string,
    value: string,
    box: Box,
    o: { max: number; min: number; weight: number; family: string; align: Align; colour: string },
  ) => {
    const fit = fitText(value, box.w, o.max, o.min, o.weight, o.family, measure);
    boxes.push({ id, kind: 'text', ...box, ...fit, minSize: o.min, maxSize: o.max, align: o.align, colour: o.colour });
  };

  const eventLine = data.eventName ? `${data.eventName} · ${data.eventYear}` : '';
  text('event', eventLine, { x: 100, y: 96, w: 640, h: 56 }, { max: 36, min: 24, weight: 600, family: DISPLAY, align: 'left', colour: theme.onBackground });

  const badge = { x: 760, y: 88, w: 220, h: 72 };
  const badgeFit = fitText(RARITY_LABEL[data.rarity], badge.w - 48, 30, 16, 600, DISPLAY, measure);
  boxes.push({ id: 'rarity', kind: 'badge', ...badge, ...badgeFit, rarity: data.rarity });

  boxes.push({ id: 'art', kind: 'art', x: 290, y: 176, w: 500, h: 625 });

  text('displayName', data.displayName, { x: 100, y: 816, w: 880, h: 104 }, { max: 92, min: 46, weight: 600, family: DISPLAY, align: 'center', colour: INK });
  text('characterName', character.name, { x: 100, y: 926, w: 880, h: 64 }, { max: 56, min: 34, weight: 600, family: DISPLAY, align: 'center', colour: INK });
  text('title', character.title, { x: 100, y: 994, w: 880, h: 52 }, { max: 40, min: 28, weight: 700, family: BODY, align: 'center', colour: INK });

  character.traits.forEach((trait, i) => {
    const pill = { x: 100 + i * 300, y: 1066, w: 280, h: 64 };
    const fit = fitText(trait, pill.w - 40, 30, 16, 600, DISPLAY, measure);
    boxes.push({ id: `trait${i}`, kind: 'pill', ...pill, ...fit });
  });

  text('cardId', `#${data.cardId}`, { x: 100, y: 1178, w: 400, h: 44 }, { max: 28, min: 18, weight: 700, family: BODY, align: 'left', colour: theme.onBackground });
  text('brand', TAGLINE_SHORT, { x: 520, y: 1178, w: 460, h: 44 }, { max: 28, min: 18, weight: 600, family: DISPLAY, align: 'right', colour: theme.onBackground });

  return {
    width: CARD_W,
    height: CARD_H,
    theme,
    characterId: data.characterId,
    accent: character.accent,
    panel: { x: 80, y: 806, w: 920, h: 344 },
    boxes,
    seed: crc32(data.cardId),
  };
}

/* ------------------------------------------------------------------ drawing */

export interface CardAssets {
  toy: CanvasImageSource;
  /** Toy selfie (4:5). When present it fills the art window and the toy becomes a corner badge. */
  photo?: CanvasImageSource;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundRect(ctx: CanvasRenderingContext2D, b: Box, r: number) {
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, r);
}

function gradient(ctx: CanvasRenderingContext2D, stops: string[], x0: number, y0: number, x1: number, y1: number) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => g.addColorStop(stops.length === 1 ? 0 : i / (stops.length - 1), c));
  return g;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

function drawPattern(ctx: CanvasRenderingContext2D, layout: Layout, inner: Box) {
  const { theme } = layout;
  const rand = mulberry32(layout.seed);
  ctx.save();
  roundRect(ctx, inner, 36);
  ctx.clip();
  ctx.fillStyle = theme.patternColour;
  if (theme.pattern === 'stripes') {
    ctx.globalAlpha = 0.07;
    for (let x = -CARD_H; x < CARD_W; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 40, 0);
      ctx.lineTo(x + 40 + CARD_H, CARD_H);
      ctx.lineTo(x + CARD_H, CARD_H);
      ctx.fill();
    }
  } else if (theme.pattern === 'stars') {
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = 0.35 + rand() * 0.6;
      const x = inner.x + rand() * inner.w;
      const y = inner.y + rand() * inner.h * 0.62;
      if (rand() < 0.25) star(ctx, x, y, 8 + rand() * 10);
      else {
        ctx.beginPath();
        ctx.arc(x, y, 2 + rand() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < 5; i++) {
      const x = inner.x + rand() * inner.w;
      const g = ctx.createLinearGradient(x - 120, 0, x + 120, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, theme.patternColour);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - 60, inner.y);
      ctx.lineTo(x + 60, inner.y);
      ctx.lineTo(x - 200, inner.y + inner.h);
      ctx.lineTo(x - 320, inner.y + inner.h);
      ctx.fill();
    }
    ctx.fillStyle = '#d4a531';
    for (let i = 0; i < 14; i++) {
      ctx.globalAlpha = 0.5 + rand() * 0.4;
      star(ctx, inner.x + 30 + rand() * (inner.w - 60), inner.y + 30 + rand() * 640, 6 + rand() * 8);
    }
  }
  ctx.restore();
}

const BADGE_FILL: Record<Rarity, string[]> = {
  common: ['#fffaf0', '#f1dfc4'],
  rare: ['#c9ecff', '#7cc6f2'],
  legendary: ['#fff1b8', '#d4a531', '#f9e7a1'],
};

function drawText(ctx: CanvasRenderingContext2D, b: TextBox | PillBox | BadgeBox, align: Align, colour: string) {
  ctx.font = b.font;
  ctx.fillStyle = colour;
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;
  const x = align === 'left' ? b.x : align === 'right' ? b.x + b.w : b.x + b.w / 2;
  ctx.fillText(b.text, x, b.y + b.h / 2 + b.size * 0.04);
}

/** Selfie in a rounded, ink-framed window, with the toy peeking in from the corner. */
function drawPhoto(ctx: CanvasRenderingContext2D, b: Box, photo: CanvasImageSource, toy: CanvasImageSource): void {
  ctx.save();
  roundRect(ctx, b, 44);
  ctx.clip();
  ctx.drawImage(photo, b.x, b.y, b.w, b.h);
  ctx.restore();
  roundRect(ctx, b, 44);
  ctx.lineWidth = 10;
  ctx.strokeStyle = INK;
  ctx.stroke();
  const tw = 200;
  const th = 250;
  ctx.save();
  ctx.translate(b.x + b.w - tw * 0.62, b.y + b.h - th * 0.92);
  ctx.rotate(0.12);
  ctx.drawImage(toy, 0, 0, tw, th);
  ctx.restore();
}

export function drawCard(ctx: CanvasRenderingContext2D, layout: Layout, assets: CardAssets): void {
  const { theme } = layout;
  ctx.clearRect(0, 0, layout.width, layout.height);

  // frame and background
  roundRect(ctx, { x: 0, y: 0, w: layout.width, h: layout.height }, 56);
  ctx.fillStyle = gradient(ctx, theme.frame, 0, 0, layout.width, layout.height);
  ctx.fill();
  const inner = { x: 28, y: 28, w: layout.width - 56, h: layout.height - 56 };
  roundRect(ctx, inner, 36);
  ctx.fillStyle = gradient(ctx, theme.background, 0, inner.y, 0, inner.y + inner.h);
  ctx.fill();
  drawPattern(ctx, layout, inner);
  roundRect(ctx, { x: 40, y: 40, w: layout.width - 80, h: layout.height - 80 }, 28);
  ctx.lineWidth = 8;
  ctx.strokeStyle = theme.frameInner;
  ctx.stroke();

  for (const b of layout.boxes) {
    if (b.kind === 'art') {
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h * 0.48;
      const glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, b.w * 0.62);
      glow.addColorStop(0, theme.glow);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(b.x - 120, b.y - 40, b.w + 240, b.h + 40);
      if (assets.photo) drawPhoto(ctx, b, assets.photo, assets.toy);
      else ctx.drawImage(assets.toy, b.x, b.y, b.w, b.h);
    }
  }

  // name panel
  ctx.save();
  ctx.shadowColor = 'rgba(91,58,41,0.22)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, layout.panel, 40);
  ctx.fillStyle = '#fffdf6';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, layout.panel, 40);
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = layout.accent;
  roundRect(ctx, { x: layout.panel.x + 360, y: 989, w: 200, h: 6 }, 3);
  ctx.fill();

  for (const b of layout.boxes) {
    if (b.kind === 'text') drawText(ctx, b, b.align, b.colour);
    else if (b.kind === 'pill' || b.kind === 'badge') {
      roundRect(ctx, b, b.h / 2);
      ctx.fillStyle =
        b.kind === 'badge' ? gradient(ctx, BADGE_FILL[b.rarity], b.x, b.y, b.x + b.w, b.y + b.h) : gradient(ctx, ['#fff6e5', '#f1dfc4'], 0, b.y, 0, b.y + b.h);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      drawText(ctx, b, 'center', INK);
    }
  }
}

/* ------------------------------------------------------------ browser glue */

const FONT_FACES = [`600 92px "Fredoka"`, `700 40px "Nunito"`];
const imageCache = new Map<CharacterId, Promise<HTMLImageElement>>();

function loadToy(id: CharacterId): Promise<HTMLImageElement> {
  let p = imageCache.get(id);
  if (!p) {
    const img = new Image();
    p = new Promise<HTMLImageElement>((resolve, reject) => {
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not load the toy picture.'));
      img.src = toyDataUrl(id);
    }).then((loaded) => (typeof loaded.decode === 'function' ? loaded.decode().then(() => loaded) : loaded));
    p.catch(() => imageCache.delete(id));
    imageCache.set(id, p);
  }
  return p;
}

async function loadFonts(sample: string): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all(FONT_FACES.map((f) => document.fonts.load(f, sample)));
}

/** Warm the toy art and card fonts (called when the quiz starts). */
export function preloadCardAssets(ids: CharacterId[]): Promise<unknown> {
  return Promise.allSettled([loadFonts('Aa'), ...ids.map(loadToy)]);
}

export async function loadCardAssets(data: CardData): Promise<CardAssets> {
  const [toy] = await Promise.all([loadToy(data.characterId), loadFonts(`${data.displayName}${data.eventName}#0123456789`)]);
  return { toy };
}

export function canvasMeasure(ctx: CanvasRenderingContext2D): Measure {
  return (text, f) => {
    ctx.font = f;
    return ctx.measureText(text).width;
  };
}

/** Lays out and draws a card onto the given canvas at full 1080×1350 resolution. */
export async function renderCardToCanvas(canvas: HTMLCanvasElement, data: CardData, photo?: CanvasImageSource): Promise<void> {
  const assets = { ...(await loadCardAssets(data)), photo };
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available on this device.');
  const layout = computeLayout(data, CARD_THEMES[data.cardTheme], canvasMeasure(ctx));
  drawCard(ctx, layout, assets);
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the PNG.'))), 'image/png'),
  );
}

export async function downloadPng(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  const blob = await canvasToPngBlob(canvas);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
