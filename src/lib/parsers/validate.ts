import { TRANSACTION_TYPES, type TransactionType } from '../db/types';
import type { RawImportRow, RowError, ValidatedRow } from './types';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}

/** Case-insensitive "sale"/"lease" → canonical value; blank → null; anything else → undefined. */
export function normalizeTransactionType(value: string): TransactionType | null | undefined {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return TRANSACTION_TYPES.find((t) => t.toLowerCase() === trimmed.toLowerCase());
}

/**
 * Required: address, lat, lng. Optional: building_name, transaction_date, type.
 * An optional field that is present must still be well-formed (ISO date,
 * Sale/Lease) so bad data is flagged at intake rather than silently stored.
 */
export function validateRow(row: RawImportRow): ValidatedRow {
  const errors: RowError[] = [];

  if (!row.address || !row.address.trim()) {
    errors.push({ field: 'address', message: 'Missing address' });
  }
  if (row.lat == null || Number.isNaN(row.lat) || row.lat < -90 || row.lat > 90) {
    errors.push({ field: 'lat', message: 'Invalid latitude' });
  }
  if (row.lng == null || Number.isNaN(row.lng) || row.lng < -180 || row.lng > 180) {
    errors.push({ field: 'lng', message: 'Invalid longitude' });
  }
  if (row.transaction_date && row.transaction_date.trim() && !isValidDate(row.transaction_date.trim())) {
    errors.push({ field: 'transaction_date', message: 'Bad transaction date format (use YYYY-MM-DD)' });
  }
  if (normalizeTransactionType(row.type ?? '') === undefined) {
    errors.push({ field: 'type', message: 'Type must be Sale or Lease' });
  }

  return { ...row, errors, isValid: errors.length === 0 };
}

export function validateRows(rows: RawImportRow[]): ValidatedRow[] {
  return rows.map(validateRow);
}
