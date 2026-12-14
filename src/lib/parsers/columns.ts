/**
 * Header-alias helpers so teams can bring spreadsheets with friendly headers
 * ("Transaction Date", "Building Name", "Lat") without renaming columns first.
 * Keys are normalized to lowercase snake_case before lookup.
 */

export function normalizeKey(key: string): string {
  return key
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function normalizeKeys(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    const nk = normalizeKey(key);
    if (nk && !(nk in out)) out[nk] = value;
  }
  return out;
}

export const COLUMN_ALIASES = {
  building_name: ['building_name', 'building', 'name'],
  address: ['address', 'street_address'],
  lat: ['lat', 'latitude'],
  lng: ['lng', 'long', 'lon', 'longitude'],
  // "sale_date" kept so files exported from earlier versions still import.
  transaction_date: ['transaction_date', 'date', 'sale_date', 'lease_date'],
  type: ['type', 'transaction_type'],
} as const;

/** First non-empty value among the aliases (row keys must already be normalized). */
export function pickValue(row: Record<string, unknown>, aliases: readonly string[]): unknown {
  for (const alias of aliases) {
    const v = row[alias];
    if (v != null && v !== '') return v;
  }
  return '';
}

export function toNumberOrNull(value: unknown): number | null {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
