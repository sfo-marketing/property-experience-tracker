export type TransactionType = 'Sale' | 'Lease';

export const TRANSACTION_TYPES: readonly TransactionType[] = ['Sale', 'Lease'];

export interface PropertyRow {
  id: string;
  building_name: string | null;
  address: string;
  lat: number;
  lng: number;
  transaction_date: string | null; // ISO date; optional
  type: TransactionType | null; // Sale | Lease; optional
  current_number: number | null;
  list_order: number | null;
  created_at: string;
}

export interface NewPropertyInput {
  building_name: string | null;
  address: string;
  lat: number;
  lng: number;
  transaction_date: string | null;
  type: TransactionType | null;
}

export interface OrderUpdate {
  id: string;
  list_order: number | null;
  current_number: number | null;
}
