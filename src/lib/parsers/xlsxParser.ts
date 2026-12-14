import * as XLSX from 'xlsx';
import { COLUMN_ALIASES, normalizeKeys, pickValue, toNumberOrNull } from './columns';
import type { RawImportRow } from './types';

function parseTransactionDate(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      const month = String(parsed.m).padStart(2, '0');
      const day = String(parsed.d).padStart(2, '0');
      return `${parsed.y}-${month}-${day}`;
    }
  }
  return String(value ?? '').trim();
}

export async function parseXlsx(file: File): Promise<RawImportRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  return rawRows.map((raw): RawImportRow => {
    const r = normalizeKeys(raw);
    return {
      building_name: String(pickValue(r, COLUMN_ALIASES.building_name)),
      address: String(pickValue(r, COLUMN_ALIASES.address)),
      lat: toNumberOrNull(pickValue(r, COLUMN_ALIASES.lat)),
      lng: toNumberOrNull(pickValue(r, COLUMN_ALIASES.lng)),
      transaction_date: parseTransactionDate(pickValue(r, COLUMN_ALIASES.transaction_date)),
      type: String(pickValue(r, COLUMN_ALIASES.type)).trim(),
    };
  });
}
