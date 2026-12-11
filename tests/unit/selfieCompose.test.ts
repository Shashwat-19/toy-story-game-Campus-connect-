import { describe, expect, it } from 'vitest';
import { CARD_THEMES } from '../../src/data/cardThemes';
import { computeLayout, drawCard, type CardData } from '../../src/services/cardGenerator';
import { renderSelfieFrame } from '../../src/vision/compose';

/** A 2D context stand-in that records every call. */
function recorder() {
  const calls: [string, ...unknown[]][] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      if (prop === 'measureText') return () => ({ width: 10 });
      if (prop.startsWith('create')) return () => ({ addColorStop() {} });
      return (...args: unknown[]) => {
        calls.push([prop, ...args]);
      };
    },
    set(target, prop: string, value) {
      target[prop] = value;
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

const video = { videoWidth: 1280, videoHeight: 720 } as HTMLVideoElement;
const accImg = { tag: 'accessory' } as unknown as HTMLImageElement;
const acc = { anchor: 'head' as const, width: 200, height: 220, ax: 100, ay: 210, scale: 1 };

describe('renderSelfieFrame', () => {
  it('draws the mirrored centre crop, then the accessory at the tracked head', () => {
    const { ctx, calls } = recorder();
    // anchor in mirrored video pixels: head at the frame centre, face 288px wide
    const anchor = { head: { x: 640, y: 200 }, eyes: { x: 640, y: 360 }, faceWidth: 288, roll: 0 };
    renderSelfieFrame(ctx, video, 800, 1000, accImg, acc, anchor);
    const names = calls.map((c) => c[0]);
    expect(names.indexOf('scale')).toBeLessThan(names.indexOf('drawImage'));
    expect(calls.find((c) => c[0] === 'scale')).toEqual(['scale', -1, 1]);
    const draws = calls.filter((c) => c[0] === 'drawImage');
    expect(draws[0]).toEqual(['drawImage', video, 352, 0, 576, 720, 0, 0, 800, 1000]);
    const k = 800 / 576;
    const translate = calls.filter((c) => c[0] === 'translate').at(-1)!;
    expect(translate[1]).toBeCloseTo((640 - 352) * k);
    expect(translate[2]).toBeCloseTo(200 * k);
    expect(draws[1]![1]).toBe(accImg);
    expect(draws[1]![4]).toBeCloseTo(288 * k); // drawn width = face width × scale
  });

  it('places the accessory at a default spot when no face is tracked', () => {
    const { ctx, calls } = recorder();
    renderSelfieFrame(ctx, video, 800, 1000, accImg, acc, null);
    const translate = calls.filter((c) => c[0] === 'translate').at(-1)!;
    expect(translate[1]).toBeCloseTo(400);
    expect(translate[2]).toBeCloseTo(200);
  });
});

describe('drawCard with a selfie', () => {
  const data: CardData = { cardId: 'abcdefghij', displayName: 'Asha', characterId: 'teddy', cardTheme: 'classic', rarity: 'common', eventName: 'Fest', eventYear: 2027 };
  const toy = { tag: 'toy' } as unknown as HTMLImageElement;
  const photo = { tag: 'photo' } as unknown as HTMLCanvasElement;

  it('puts the photo in the art window and the toy as a smaller badge', () => {
    const { ctx, calls } = recorder();
    const layout = computeLayout(data, CARD_THEMES.classic, () => 10);
    drawCard(ctx, layout, { toy, photo });
    const draws = calls.filter((c) => c[0] === 'drawImage');
    const art = layout.boxes.find((b) => b.kind === 'art')!;
    expect(draws.find((c) => c[1] === photo)).toEqual(['drawImage', photo, art.x, art.y, art.w, art.h]);
    const toyDraw = draws.find((c) => c[1] === toy)!;
    expect(toyDraw[3] as number).toBeLessThan(art.w / 2);
    expect(calls.some((c) => c[0] === 'clip')).toBe(true);
  });

  it('without a photo draws the toy across the whole art window, as before', () => {
    const { ctx, calls } = recorder();
    const layout = computeLayout(data, CARD_THEMES.classic, () => 10);
    drawCard(ctx, layout, { toy });
    const art = layout.boxes.find((b) => b.kind === 'art')!;
    expect(calls.filter((c) => c[0] === 'drawImage')).toEqual([['drawImage', toy, art.x, art.y, art.w, art.h]]);
  });
});

describe('renderSelfieFrame before the accessory art has loaded', () => {
  it('draws just the camera image', () => {
    const { ctx, calls } = recorder();
    renderSelfieFrame(ctx, video, 800, 1000, null, acc, null);
    expect(calls.filter((c) => c[0] === 'drawImage')).toHaveLength(1);
  });
});
