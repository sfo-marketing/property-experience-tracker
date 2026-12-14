import type { PropertyRow } from '../db/types';

/** Returns properties that are not in the hidden set. */
export function filterVisibleProperties(
  properties: PropertyRow[],
  hiddenIds: ReadonlySet<string>,
): PropertyRow[] {
  if (hiddenIds.size === 0) return properties;
  return properties.filter((p) => !hiddenIds.has(p.id));
}

export function partitionByVisibility<T extends { id: string }>(
  rows: T[],
  hiddenIds: ReadonlySet<string>,
): { visible: T[]; hidden: T[] } {
  if (hiddenIds.size === 0) return { visible: rows, hidden: [] };
  const visible: T[] = [];
  const hidden: T[] = [];
  for (const row of rows) {
    (hiddenIds.has(row.id) ? hidden : visible).push(row);
  }
  return { visible, hidden };
}
