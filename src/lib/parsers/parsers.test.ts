import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCsv } from './csvParser';
import { parseXlsx } from './xlsxParser';
import { validateRow, validateRows } from './validate';

const FIXTURE_DIR = resolve(__dirname, '../../../public/sample-data');

describe('Phase 1 checkpoint: sample-properties fixtures', () => {
  it('CSV: 20 rows parsed, 18 valid, 2 flagged (bad type, bad lat)', async () => {
    const buffer = readFileSync(resolve(FIXTURE_DIR, 'sample-properties.csv'));
    const file = new File([buffer], 'sample-properties.csv', { type: 'text/csv' });
    const rows = await parseCsv(file);
    expect(rows).toHaveLength(20);

    const validated = validateRows(rows);
    const invalid = validated.filter((r) => !r.isValid);
    const valid = validated.filter((r) => r.isValid);
    expect(invalid).toHaveLength(2);
    expect(valid).toHaveLength(18);

    // Missing transaction date is allowed; the bad Type ("Rental") is what fails.
    const badType = invalid.find((r) => r.building_name === 'Metro Hall Annex');
    expect(badType?.transaction_date).toBe('');
    expect(badType?.errors.map((e) => e.field)).toEqual(['type']);

    const badLat = invalid.find((r) => r.building_name === 'Wellington Yards');
    expect(badLat?.errors.map((e) => e.field)).toContain('lat');
  });

  it('XLSX: same 20 rows, same 2 broken rows', async () => {
    const buffer = readFileSync(resolve(FIXTURE_DIR, 'sample-properties.xlsx'));
    const file = new File([buffer], 'sample-properties.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const rows = await parseXlsx(file);
    expect(rows).toHaveLength(20);

    const validated = validateRows(rows);
    expect(validated.filter((r) => !r.isValid)).toHaveLength(2);
    expect(validated.filter((r) => r.isValid)).toHaveLength(18);
  });
});

describe('validateRow', () => {
  it('accepts rows with missing building name when other required fields are present', () => {
    const result = validateRow({
      building_name: '',
      address: '100 King St W',
      lat: 43.65,
      lng: -79.38,
      transaction_date: '2025-01-15',
      type: 'Sale',
    });
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('accepts a missing transaction date and a missing type (both optional)', () => {
    const result = validateRow({
      building_name: '',
      address: '100 King St W',
      lat: 43.65,
      lng: -79.38,
      transaction_date: '',
      type: '',
    });
    expect(result.isValid).toBe(true);
  });

  it('rejects a malformed transaction date when one is provided', () => {
    const result = validateRow({
      building_name: '',
      address: '1 Main',
      lat: 1,
      lng: 1,
      transaction_date: '06/01/2024',
      type: '',
    });
    expect(result.errors.map((e) => e.field)).toEqual(['transaction_date']);
  });

  it('accepts Sale/Lease in any case and rejects other types', () => {
    const base = { building_name: '', address: '1 Main', lat: 1, lng: 1, transaction_date: '' };
    expect(validateRow({ ...base, type: 'lease' }).isValid).toBe(true);
    expect(validateRow({ ...base, type: ' SALE ' }).isValid).toBe(true);
    expect(validateRow({ ...base, type: 'Rental' }).errors.map((e) => e.field)).toEqual(['type']);
  });
});

describe('header aliases', () => {
  it('reads friendly headers and legacy sale_date', async () => {
    const csv = 'Building Name,Address,Latitude,Longitude,Transaction Date,Type\nTower,1 Main St,43.1,-79.2,2024-05-01,lease\n';
    const [row] = await parseCsv(new File([csv], 'x.csv', { type: 'text/csv' }));
    expect(row).toEqual({
      building_name: 'Tower',
      address: '1 Main St',
      lat: 43.1,
      lng: -79.2,
      transaction_date: '2024-05-01',
      type: 'lease',
    });

    const legacy = 'address,lat,lng,sale_date\n2 Main,1,2,2023-02-03\n';
    const [old] = await parseCsv(new File([legacy], 'y.csv', { type: 'text/csv' }));
    expect(old.transaction_date).toBe('2023-02-03');
    expect(old.type).toBe('');
  });
});

// data/ is gitignored (real datasets never ship in the repo), so this only runs where the file exists locally.
const GEOCODED_FILE = resolve(__dirname, '../../../data/test-geocode-geocoded.xlsx');

describe('geocoded XLSX export', () => {
  it.skipIf(!existsSync(GEOCODED_FILE))('reads long column and Excel serial transaction dates', async () => {
    const buffer = readFileSync(GEOCODED_FILE);
    const file = new File([buffer], 'test-geocode-geocoded.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const rows = await parseXlsx(file);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0].lng).toBeCloseTo(-122.3930975, 4);
    expect(rows[0].lat).toBeCloseTo(37.7793221, 4);
    expect(rows[0].transaction_date).toBe('2026-07-01');

    expect(validateRows(rows).some((r) => r.isValid)).toBe(true);
  });
});
