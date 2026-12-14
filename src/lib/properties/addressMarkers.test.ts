import { describe, expect, it } from 'vitest';
import { buildAddressMarkers, countTransactionsByAddress } from './addressMarkers';
import type { PropertyRow } from '../db/types';

function row(id: string, address: string, date: string | null, extra: Partial<PropertyRow> = {}): PropertyRow {
  return {
    id,
    building_name: null,
    address,
    lat: 1,
    lng: 2,
    transaction_date: date,
    type: null,
    current_number: null,
    list_order: null,
    created_at: '2024-01-01T00:00:00Z',
    ...extra,
  };
}

describe('buildAddressMarkers', () => {
  it('plots one marker per address, tiered by transaction count', () => {
    const markers = buildAddressMarkers(
      [
        row('a1', '1 Main St', '2024-01-01'),
        row('b1', '2 Main St', '2023-01-01'),
        row('b2', '2 main st ', '2024-01-01'),
        row('c1', '3 Main St', '2021-01-01'),
        row('c2', '3 Main St', '2022-01-01'),
        row('c3', '3 Main St', '2023-01-01'),
        row('c4', '3 Main St', '2024-01-01'),
      ],
      new Set(),
    );
    expect(markers).toHaveLength(3);
    const byAddress = Object.fromEntries(markers.map((m) => [m.address.trim().toLowerCase(), m]));
    expect(byAddress['1 main st'].tier).toBe(1);
    expect(byAddress['2 main st'].tier).toBe(2);
    expect(byAddress['3 main st'].tier).toBe(4);
    expect(byAddress['3 main st'].transactionCount).toBe(4);
  });

  it('represents the address by its most recent transaction, with transactions newest first', () => {
    const [marker] = buildAddressMarkers(
      [
        row('old', '1 Main St', '2020-01-01', { type: 'Sale', current_number: 9 }),
        row('new', '1 Main St', '2025-01-01', { type: 'Lease', current_number: 3 }),
      ],
      new Set(),
    );
    expect(marker.id).toBe('new');
    expect(marker.current_number).toBe(3);
    expect(marker.transactions.map((t) => [t.id, t.type])).toEqual([
      ['new', 'Lease'],
      ['old', 'Sale'],
    ]);
  });

  it('still counts hidden older duplicates toward the color tier', () => {
    const [marker] = buildAddressMarkers(
      [row('old', '1 Main St', '2020-01-01'), row('new', '1 Main St', '2025-01-01')],
      new Set(['old']),
    );
    expect(marker.id).toBe('new');
    expect(marker.tier).toBe(2);
  });

  it('omits an address whose rows are all hidden', () => {
    expect(buildAddressMarkers([row('a', '1 Main St', null)], new Set(['a']))).toEqual([]);
  });

  it('handles undated transactions (sorted last) and the tier assignment', () => {
    const [marker] = buildAddressMarkers(
      [row('u', '1 Main St', null), row('d', '1 Main St', '2024-01-01'), row('u2', '1 Main St', null)],
      new Set(),
    );
    expect(marker.id).toBe('d');
    expect(marker.tier).toBe(3);
  });
});

describe('countTransactionsByAddress', () => {
  it('groups by normalized address regardless of visibility', () => {
    const counts = countTransactionsByAddress([row('a', '1 Main St', null), row('b', ' 1  MAIN st', null)]);
    expect(counts.get('1 main st')).toBe(2);
  });
});
