import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MARKER_COLORS,
  colorForTier,
  isHexColor,
  normalizeHex,
  readableTextColor,
  tierForCount,
} from './markerColors';

describe('tierForCount', () => {
  it('maps one / two / three / four-or-more transactions to tiers 1-4', () => {
    expect([1, 2, 3, 4, 10].map(tierForCount)).toEqual([1, 2, 3, 4, 4]);
  });
});

describe('defaults', () => {
  it('uses blue, then Colliers yellow, orange and red', () => {
    expect(colorForTier(DEFAULT_MARKER_COLORS, 1)).toBe('#4D93FF');
    expect(colorForTier(DEFAULT_MARKER_COLORS, 2)).toBe('#ffd600');
    expect(colorForTier(DEFAULT_MARKER_COLORS, 3)).toBe('#e97924');
    expect(colorForTier(DEFAULT_MARKER_COLORS, 4)).toBe('#ee3124');
  });
});

describe('hex helpers', () => {
  it('validates and normalizes hex colors', () => {
    expect(isHexColor('#abc')).toBe(true);
    expect(isHexColor('abc')).toBe(false);
    expect(isHexColor('#12345')).toBe(false);
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
  });

  it('picks dark text on pale fills and white on saturated fills', () => {
    expect(readableTextColor('#ffffcc')).toBe('#000759');
    expect(readableTextColor('#000759')).toBe('#ffffff');
    expect(readableTextColor(DEFAULT_MARKER_COLORS.one)).toBe('#ffffff');
  });
});
