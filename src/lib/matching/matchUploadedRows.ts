import type { PropertyRow } from '../db/types';
import type { RawImportRow } from '../parsers/types';
import { addressesMatch, isExactAddressMatch } from './addressMatch';
import { computeFieldUpdates, type FieldUpdate } from './diffProperties';
import { normalizeTransactionType } from '../parsers/validate';

export interface MatchedRow {
  kind: 'matched';
  uploadedRow: RawImportRow;
  existing: PropertyRow;
  isExactMatch: boolean;
  updates: FieldUpdate[];
}

export interface NewRow {
  kind: 'new';
  uploadedRow: RawImportRow;
}

export type RowMatchResult = MatchedRow | NewRow;

/**
 * An uploaded row describes the *same* transaction as an existing property
 * unless both carry a transaction date (or type) and they differ. Same address
 * with a different date/type is a separate transaction (e.g. a lease after a
 * sale) and must be inserted, not folded into the existing record.
 */
export function isSameTransaction(existing: PropertyRow, uploaded: RawImportRow): boolean {
  const existingDate = existing.transaction_date ?? '';
  const uploadedDate = (uploaded.transaction_date ?? '').trim();
  if (existingDate && uploadedDate && existingDate !== uploadedDate) return false;
  const existingType = existing.type ?? '';
  const uploadedType = normalizeTransactionType(uploaded.type ?? '') ?? '';
  if (existingType && uploadedType && existingType !== uploadedType) return false;
  return true;
}

/**
 * Matches each uploaded row against existing properties by fuzzy address.
 * Only a candidate describing the same transaction (see isSameTransaction)
 * counts as a match; otherwise the row is new.

 * When multiple existing properties fuzzy-match the same uploaded address
 * (rare — e.g. "1 Main St" and "100 Main St" both containing "1 Main St"),
 * this takes the first candidate; the exact-match flag and the per-row
 * confirmation step downstream are what catch a wrong pick, not this
 * function trying to disambiguate further.
 */
export function matchUploadedRows(uploadedRows: RawImportRow[], existingProperties: PropertyRow[]): RowMatchResult[] {
  return uploadedRows.map((uploadedRow): RowMatchResult => {
    const candidate = existingProperties.find(
      (p) => addressesMatch(p.address, uploadedRow.address) && isSameTransaction(p, uploadedRow),
    );
    if (!candidate) {
      return { kind: 'new', uploadedRow };
    }
    return {
      kind: 'matched',
      uploadedRow,
      existing: candidate,
      isExactMatch: isExactAddressMatch(candidate.address, uploadedRow.address),
      updates: computeFieldUpdates(candidate, uploadedRow),
    };
  });
}
