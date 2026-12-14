import { api } from './http';

export interface ClientSummary {
  id: string;
  slug: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  published: boolean;
  has_pin: boolean;
  last_viewed_at: string | null;
  created_at: string;
}

export interface NewClientInput {
  name: string;
  address: string;
  lat: number;
  lng: number;
  pin?: string;
  published?: boolean;
}

export const fetchClients = () => api<ClientSummary[]>('/api/admin/clients');
export const createClient = (input: NewClientInput) => api<ClientSummary>('/api/admin/clients', { method: 'POST', json: input });
export const updateClient = (id: string, patch: Partial<Omit<NewClientInput, 'pin'>> & { pin?: string | null }) =>
  api<ClientSummary>(`/api/admin/clients/${id}`, { method: 'PATCH', json: patch });
export const deleteClient = (id: string) => api<{ success: true }>(`/api/admin/clients/${id}`, { method: 'DELETE' });

export function clientUrl(slug: string): string {
  const base = (process.env.NEXT_PUBLIC_BASE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');
  return `${base}/map/${slug}`;
}
