import type { PropertyRow, TransactionType } from '../db/types';
import { normalizeAddress } from '../matching/addressMatch';
import { tierForCount, type TransactionTier } from '../map/markerColors';
import { compareTransactionDateDesc } from './duplicateAddresses';

export interface MarkerTransaction {
  id: string;
  transaction_date: string | null;
  type: TransactionType | null;
}

/** One map marker per address, representing every transaction recorded there. */
export interface AddressMarker {
  /** Id of the representative (most recent visible) transaction row. */
  id: string;
  address: string;
  building_name: string | null;
  lat: number;
  lng: number;
  current_number: number | null;
  transactionCount: number;
  tier: TransactionTier;
  /** All transactions at this address, most recent first. */
  transactions: MarkerTransaction[];
}

/** Transactions per normalized address, counting every row regardless of visibility. */
export function countTransactionsByAddress(properties: readonly PropertyRow[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const p of properties) {
    const key = normalizeAddress(p.address);
    if (!key) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

/**
 * Collapses properties to a single marker per exact normalized address. The
 * marker's position, building name and number come from the most recent
 * transaction that isn't hidden; its color tier comes from how many
 * transactions exist at the address in total (hidden older duplicates still
 * count — hiding only affects what is listed, not the fact a space transacted).
 * An address whose rows are all hidden gets no marker.
 */
export function buildAddressMarkers(
  properties: readonly PropertyRow[],
  hiddenIds: ReadonlySet<string>,
): AddressMarker[] {
  const groups = new Map<string, PropertyRow[]>();
  for (const p of properties) {
    const key = normalizeAddress(p.address);
    if (!key) continue;
    const group = groups.get(key);
    if (group) group.push(p);
    else groups.set(key, [p]);
  }

  const markers: AddressMarker[] = [];
  for (const group of groups.values()) {
    const sorted = [...group].sort(compareTransactionDateDesc);
    const representative = sorted.find((p) => !hiddenIds.has(p.id));
    if (!representative) continue;
    markers.push({
      id: representative.id,
      address: representative.address,
      building_name: representative.building_name,
      lat: representative.lat,
      lng: representative.lng,
      current_number: representative.current_number,
      transactionCount: sorted.length,
      tier: tierForCount(sorted.length),
      transactions: sorted.map((p) => ({ id: p.id, transaction_date: p.transaction_date, type: p.type })),
    });
  }
  return markers;
}
