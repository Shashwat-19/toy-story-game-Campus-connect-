import { describe, expect, it } from 'vitest';
import { CHARACTER_IDS } from '../../src/data/characters';
import { accessoryDataUrl, getAccessory } from '../../src/components/Toys/accessories';

describe('toy selfie accessories', () => {
  it.each(CHARACTER_IDS)('%s has a well-formed accessory', (id) => {
    const a = getAccessory(id);
    expect(['head', 'eyes']).toContain(a.anchor);
    expect(a.svg.startsWith('<svg')).toBe(true);
    expect(a.svg).toContain(`viewBox="0 0 ${a.width} ${a.height}"`);
    expect(a.ax).toBeGreaterThanOrEqual(0);
    expect(a.ax).toBeLessThanOrEqual(a.width);
    expect(a.ay).toBeGreaterThanOrEqual(0);
    expect(a.ay).toBeLessThanOrEqual(a.height);
    expect(a.scale).toBeGreaterThan(0.5);
    expect(a.scale).toBeLessThan(2);
    expect(a.label.length).toBeGreaterThan(3);
    expect(accessoryDataUrl(id).startsWith('data:image/svg+xml')).toBe(true);
  });

  it('gives every toy its own accessory', () => {
    const svgs = new Set(CHARACTER_IDS.map((id) => getAccessory(id).svg));
    expect(svgs.size).toBe(CHARACTER_IDS.length);
  });
});
