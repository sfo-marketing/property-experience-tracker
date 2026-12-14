import { describe, expect, it } from 'vitest';
import {
  filterVisibleProperties,
  partitionByVisibility,
} from './visibility';
import type { PropertyRow } from '../db/types';

function row(id: string): PropertyRow {
  return {
    id,
    building_name: null,
    address: `${id} St`,
    lat: 0,
    lng: 0,
    transaction_date: '2024-01-01',
    type: null,
    current_number: null,
    list_order: null,
    created_at: '2024-01-01T00:00:00Z',
  };
}

describe('filterVisibleProperties', () => {
  it('returns all rows when nothing is hidden', () => {
    const rows = [row('a'), row('b')];
    expect(filterVisibleProperties(rows, new Set())).toEqual(rows);
  });

  it('excludes hidden ids', () => {
    const rows = [row('a'), row('b'), row('c')];
    expect(filterVisibleProperties(rows, new Set(['b'])).map((r) => r.id)).toEqual(['a', 'c']);
  });
});

describe('partitionByVisibility', () => {
  it('splits visible and hidden while preserving order', () => {
    const rows = [row('a'), row('b'), row('c')];
    expect(partitionByVisibility(rows, new Set(['b']))).toEqual({
      visible: [rows[0], rows[2]],
      hidden: [rows[1]],
    });
  });
});
