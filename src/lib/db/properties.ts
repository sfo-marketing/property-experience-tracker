import { api } from './http';
import type { NewPropertyInput, OrderUpdate, PropertyRow, TransactionType } from './types';
import type { UpdatableField } from '../matching/diffProperties';

// Admin-side data access. All calls go through the authenticated /api/admin/* routes;
// the browser never talks to the database directly.

export const fetchAllProperties = () => api<PropertyRow[]>('/api/admin/properties');

export const bulkInsertProperties = (rows: NewPropertyInput[]) =>
  rows.length === 0 ? Promise.resolve([] as PropertyRow[]) : api<PropertyRow[]>('/api/admin/properties', { method: 'POST', json: rows });

/** Applies a user-confirmed set of field-level updates (see MatchReviewStep). */
export async function updatePropertyFields(id: string, fields: Partial<Record<UpdatableField, string>>): Promise<void> {
  if (Object.keys(fields).length === 0) return;
  await api(`/api/admin/properties/${id}`, { method: 'PATCH', json: fields });
}

/** Editable columns for the Data intake property table (includes lat/lng). */
export type PropertyRecordUpdate = Partial<{
  building_name: string | null;
  address: string;
  lat: number;
  lng: number;
  transaction_date: string | null;
  type: TransactionType | null;
}>;

export async function updatePropertyRecord(id: string, fields: PropertyRecordUpdate): Promise<void> {
  if (Object.keys(fields).length === 0) return;
  await api(`/api/admin/properties/${id}`, { method: 'PATCH', json: fields });
}

export async function bulkUpdateOrder(updates: OrderUpdate[]): Promise<void> {
  if (updates.length === 0) return;
  await api('/api/admin/properties/order', { method: 'POST', json: updates });
}

/** Deletes ALL properties. Irreversible. */
export const clearAllProperties = () => api<{ deleted: number }>('/api/admin/properties', { method: 'DELETE' });
