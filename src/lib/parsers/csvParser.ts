import Papa from 'papaparse';
import { COLUMN_ALIASES, normalizeKeys, pickValue, toNumberOrNull } from './columns';
import type { RawImportRow } from './types';

export async function parseCsv(file: File): Promise<RawImportRow[]> {
  // Parse from text rather than passing the File directly to Papa — its
  // File-streaming mode needs FileReaderSync, which only exists in Web
  // Worker contexts (not the main thread, and not Node test environments).
  const text = await file.text();
  const results = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });
  if (results.errors.length > 0) {
    throw new Error(results.errors[0].message);
  }
  return results.data.map((raw): RawImportRow => {
    const r = normalizeKeys(raw);
    return {
      building_name: String(pickValue(r, COLUMN_ALIASES.building_name)),
      address: String(pickValue(r, COLUMN_ALIASES.address)),
      lat: toNumberOrNull(pickValue(r, COLUMN_ALIASES.lat)),
      lng: toNumberOrNull(pickValue(r, COLUMN_ALIASES.lng)),
      transaction_date: String(pickValue(r, COLUMN_ALIASES.transaction_date)).trim(),
      type: String(pickValue(r, COLUMN_ALIASES.type)).trim(),
    };
  });
}
