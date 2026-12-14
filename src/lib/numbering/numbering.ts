export interface NumberableRow {
  id: string;
  address: string;
  // Nullable at the DB layer (see neon/0001_create_properties.sql);
  // app-layer intake validation guarantees it's set before insert, but the type
  // here stays honest about the schema rather than asserting it away.
  transaction_date: string | null; // ISO date (YYYY-MM-DD)
  list_order: number | null;
  current_number: number | null;
}

export interface OrderAssignment {
  id: string;
  list_order: number;
  current_number: number;
}

/** An order write; nulls remove a row's numbering. */
export interface OrderChange {
  id: string;
  list_order: number | null;
  current_number: number | null;
}

/** Changes that strip numbering from every row that has any. */
export function clearNumbering(rows: NumberableRow[]): OrderChange[] {
  return rows
    .filter((r) => r.list_order != null || r.current_number != null)
    .map((r) => ({ id: r.id, list_order: null, current_number: null }));
}

/**
 * Sort by transaction_date DESC (most recent transaction = 1; undated last), tie-break by address ASC.
 * Assigns sequential 1..N. This is the "seed" behavior for the renumber button.
 */
export function seedRenumber(rows: NumberableRow[]): OrderAssignment[] {
  const sorted = [...rows].sort((a, b) => {
    const aDate = a.transaction_date ?? '';
    const bDate = b.transaction_date ?? '';
    if (aDate !== bDate) return aDate > bDate ? -1 : 1;
    return a.address.localeCompare(b.address);
  });
  return sorted.map((row, i) => ({ id: row.id, list_order: i + 1, current_number: i + 1 }));
}

/**
 * Given rows already in the user's desired final order (e.g. post drag-and-drop),
 * assign sequential 1..N by array index. list_order is the single source of truth
 * that current_number is derived from.
 */
export function applyManualReorder(orderedRows: NumberableRow[]): OrderAssignment[] {
  return orderedRows.map((row, i) => ({ id: row.id, list_order: i + 1, current_number: i + 1 }));
}

/**
 * True if any row already has a non-null list_order — gates the overwrite-confirm
 * modal before seedRenumber would wipe a prior manual adjustment.
 */
export function hasManualOverride(rows: NumberableRow[]): boolean {
  return rows.some((row) => row.list_order != null);
}

/**
 * Display order for the property list: by list_order ascending (unnumbered rows
 * last), tie-broken by transaction_date descending — mirrors the reference prototype's
 * getListRows behavior.
 */
export function getListRows<T extends NumberableRow>(inBoundsRows: T[]): T[] {
  return [...inBoundsRows].sort((a, b) => {
    const ao = a.list_order ?? Number.MAX_SAFE_INTEGER;
    const bo = b.list_order ?? Number.MAX_SAFE_INTEGER;
    if (ao !== bo) return ao - bo;
    return (b.transaction_date ?? '').localeCompare(a.transaction_date ?? '');
  });
}
