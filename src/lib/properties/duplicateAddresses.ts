import { normalizeAddress } from '../matching/addressMatch';

export interface AddressTransactionRow {
  id: string;
  address: string;
  transaction_date: string | null;
}

/**
 * Compare transaction dates descending (most recent first). Null/invalid dates sort
 * last. Equal dates break ties by id for a stable keep/hide choice.
 */
export function compareTransactionDateDesc(a: AddressTransactionRow, b: AddressTransactionRow): number {
  const aTime = transactionDateSortKey(a.transaction_date);
  const bTime = transactionDateSortKey(b.transaction_date);
  if (bTime !== aTime) return bTime - aTime;
  return a.id.localeCompare(b.id);
}

function transactionDateSortKey(transactionDate: string | null): number {
  if (!transactionDate) return Number.NEGATIVE_INFINITY;
  const t = Date.parse(transactionDate);
  return Number.isNaN(t) ? Number.NEGATIVE_INFINITY : t;
}

/**
 * Spaces can transact more than once (same address, different transaction dates).
 * Returns ids that are older transactions at an address that has a more recent one —
 * these should be auto-hidden on upload, not deleted.
 *
 * Grouping uses exact normalized address (same as intake exact-match), not
 * fuzzy substring matching, so "1 Main" and "100 Main" stay distinct.
 */
export function findSupersededDuplicateIds(properties: AddressTransactionRow[]): Set<string> {
  const byAddress = new Map<string, AddressTransactionRow[]>();
  for (const property of properties) {
    const key = normalizeAddress(property.address);
    if (!key) continue;
    const group = byAddress.get(key);
    if (group) group.push(property);
    else byAddress.set(key, [property]);
  }

  const superseded = new Set<string>();
  for (const group of byAddress.values()) {
    if (group.length < 2) continue;
    const sorted = [...group].sort(compareTransactionDateDesc);
    for (let i = 1; i < sorted.length; i += 1) {
      superseded.add(sorted[i].id);
    }
  }
  return superseded;
}

/** True when this row is an older transaction at a duplicated address and currently hidden. */
export function isDuplicateHidden(
  id: string,
  hiddenIds: ReadonlySet<string>,
  supersededDuplicateIds: ReadonlySet<string>,
): boolean {
  return hiddenIds.has(id) && supersededDuplicateIds.has(id);
}
