export interface RawImportRow {
  building_name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  transaction_date: string; // empty string if absent (optional)
  type: string; // "Sale" | "Lease" (any case) or empty (optional)
}

export interface RowError {
  field: 'building_name' | 'address' | 'lat' | 'lng' | 'transaction_date' | 'type';
  message: string;
}

export interface ValidatedRow extends RawImportRow {
  errors: RowError[];
  isValid: boolean;
}
