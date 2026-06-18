import { describe, it, expect } from 'vitest';
import {
  getStoneColorEmoji,
  getStoneColorValue,
  hexToHsl,
  hslToHex,
  hexToRgba,
} from './colorUtils';

describe('getStoneColorEmoji', () => {
  it('returns ❌ for None', () => {
    expect(getStoneColorEmoji('None')).toBe('❌');
  });
  it('returns empty string for other colors', () => {
    expect(getStoneColorEmoji('Red')).toBe('');
    expect(getStoneColorEmoji('Magenta')).toBe('');
  });
});

describe('getStoneColorValue', () => {
  it('returns known hex for known stone colors', () => {
    expect(getStoneColorValue('White')).toBe('#ffffff');
    expect(getStoneColorValue('Red')).toBe('#ff0000');
    expect(getStoneColorValue('Black')).toBe('#000000');
  });
  it('returns #cccccc for unknown colors', () => {
    expect(getStoneColorValue('Magenta')).toBe('#cccccc');
  });
});

describe('hexToHsl', () => {
  it('parses white / black', () => {
    expect(hexToHsl('#ffffff')).toEqual({ h: 0, s: 0, l: 100 });
    expect(hexToHsl('#000000')).toEqual({ h: 0, s: 0, l: 0 });
  });
  it('parses pure red with full saturation', () => {
    const r = hexToHsl('#ff0000');
    expect(r.s).toBe(100);
    expect(r.l).toBe(50);
  });
  it('returns a sensible fallback for invalid hex', () => {
    expect(hexToHsl('not-a-color')).toEqual({ h: 0, s: 0, l: 50 });
  });
});

describe('hexToHsl → hslToHex round-trip', () => {
  it('preserves s and l for primary colors (h may drift ≤1 due to rounding)', () => {
    for (const hex of ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#00ffff', '#ff00ff']) {
      const hsl = hexToHsl(hex);
      const back = hexToHsl(hslToHex(hsl.h, hsl.s, hsl.l));
      expect(Math.abs(back.h - hsl.h)).toBeLessThanOrEqual(1);
      expect(back.s).toBe(hsl.s);
      expect(back.l).toBe(hsl.l);
    }
  });
});

describe('hexToRgba', () => {
  it('formats a valid hex into rgba()', () => {
    expect(hexToRgba('#ff0000', 0.5)).toBe('rgba(255, 0, 0, 0.5)');
  });
  it('falls back to black for invalid hex', () => {
    expect(hexToRgba('not-hex', 0.25)).toBe('rgba(0, 0, 0, 0.25)');
  });
});
