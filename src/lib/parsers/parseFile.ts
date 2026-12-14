import { parseCsv } from './csvParser';
import { parseXlsx } from './xlsxParser';
import type { RawImportRow } from './types';

export function parseFile(file: File): Promise<RawImportRow[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.xlsx')) return parseXlsx(file);
  return parseCsv(file);
}
