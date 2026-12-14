import type { RawImportRow } from '../parsers/types';
import { normalizeTransactionType, validateRow } from '../parsers/validate';
import type { NewPropertyInput, TransactionType } from '../db/types';

/** Form strings for create/edit rows on the Data intake property table. */
export interface PropertyDraftFields {
  building_name: string;
  address: string;
  lat: string;
  lng: string;
  transaction_date: string;
  type: string;
}

export const EMPTY_PROPERTY_DRAFT: PropertyDraftFields = {
  building_name: '',
  address: '',
  lat: '',
  lng: '',
  transaction_date: '',
  type: '',
};

export function propertyToDraft(row: {
  building_name: string | null;
  address: string;
  lat: number;
  lng: number;
  transaction_date: string | null;
  type: TransactionType | null;
}): PropertyDraftFields {
  return {
    building_name: row.building_name ?? '',
    address: row.address,
    lat: String(row.lat),
    lng: String(row.lng),
    transaction_date: row.transaction_date ?? '',
    type: row.type ?? '',
  };
}

function parseCoordinate(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

export function draftToRawImportRow(draft: PropertyDraftFields): RawImportRow {
  return {
    building_name: draft.building_name.trim(),
    address: draft.address,
    lat: parseCoordinate(draft.lat),
    lng: parseCoordinate(draft.lng),
    transaction_date: draft.transaction_date.trim(),
    type: draft.type.trim(),
  };
}

/** Converts a validated import row into the shape the database stores. */
export function rawRowToNewProperty(row: RawImportRow): NewPropertyInput {
  return {
    building_name: row.building_name.trim() || null,
    address: row.address.trim(),
    lat: row.lat as number,
    lng: row.lng as number,
    transaction_date: row.transaction_date.trim() || null,
    type: normalizeTransactionType(row.type) ?? null,
  };
}

/**
 * Validates a draft with the same rules as file intake. On success returns a
 * NewPropertyInput ready for insert/update; on failure returns field errors.
 */
export function validatePropertyDraft(
  draft: PropertyDraftFields,
): { ok: true; value: NewPropertyInput } | { ok: false; errors: string[] } {
  const validated = validateRow(draftToRawImportRow(draft));
  if (!validated.isValid) {
    return { ok: false, errors: validated.errors.map((e) => e.message) };
  }
  return { ok: true, value: rawRowToNewProperty(validated) };
}
