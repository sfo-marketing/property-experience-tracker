/** Marker color per transaction tier. Defaults follow the brand palette. */
export interface MarkerColors {
  /** Address with one transaction. */
  one: string;
  /** Address with two transactions. */
  two: string;
  /** Address with three transactions. */
  three: string;
  /** Address with four or more transactions. */
  fourPlus: string;
}

export const DEFAULT_MARKER_COLORS: MarkerColors = {
  one: '#4D93FF', // --color-light-blue
  two: '#ffd600', // Colliers yellow
  three: '#e97924', // Colliers orange
  fourPlus: '#ee3124', // Colliers red
};

export type TransactionTier = 1 | 2 | 3 | 4;

export function tierForCount(count: number): TransactionTier {
  if (count >= 4) return 4;
  if (count === 3) return 3;
  if (count === 2) return 2;
  return 1;
}

export function colorForTier(colors: MarkerColors, tier: TransactionTier): string {
  return [colors.one, colors.two, colors.three, colors.fourPlus][tier - 1];
}

const HEX_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_RE.test(value);
}

/** Expands #abc to #aabbcc and lowercases so values compare and render consistently. */
export function normalizeHex(value: string): string {
  const v = value.toLowerCase();
  if (v.length === 4) return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  return v;
}

export function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const h = normalizeHex(hex);
  return {
    r: parseInt(h.slice(1, 3), 16) / 255,
    g: parseInt(h.slice(3, 5), 16) / 255,
    b: parseInt(h.slice(5, 7), 16) / 255,
  };
}

/** Dark text on pale fills, white text on everything else (number labels on markers). */
export function readableTextColor(hex: string): string {
  const { r, g, b } = hexToRgb01(hex);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.6 ? '#000759' : '#ffffff';
}
