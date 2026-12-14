import 'server-only';
import { query, sql } from './db';
import type { NewPropertyInput, OrderUpdate, PropertyRow } from '../db/types';
import { SETTINGS_ROW_ID, sanitizeSettings, type AppSettings } from '../settings/appSettings';

const PROPERTY_COLUMNS = `id, building_name, address, lat, lng, transaction_date::text as transaction_date,
  type, current_number, list_order, created_at::text as created_at`;

const EDITABLE = new Set(['building_name', 'address', 'lat', 'lng', 'transaction_date', 'type']);

export async function listProperties(): Promise<PropertyRow[]> {
  return query<PropertyRow>(`select ${PROPERTY_COLUMNS} from public.properties`);
}

export async function insertProperties(rows: NewPropertyInput[]): Promise<PropertyRow[]> {
  if (rows.length === 0) return [];
  return query<PropertyRow>(
    `insert into public.properties (building_name, address, lat, lng, transaction_date, type)
     select building_name, address, lat, lng, transaction_date, type
     from jsonb_to_recordset($1::jsonb)
       as t(building_name text, address text, lat float8, lng float8, transaction_date date, type text)
     returning ${PROPERTY_COLUMNS}`,
    [JSON.stringify(rows)],
  );
}

/** Updates whitelisted columns only; unknown keys are ignored. */
export async function updateProperty(id: string, fields: Record<string, unknown>): Promise<void> {
  const keys = Object.keys(fields).filter((k) => EDITABLE.has(k));
  if (keys.length === 0) return;
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(', ');
  await query(`update public.properties set ${sets} where id = $1`, [id, ...keys.map((k) => fields[k])]);
}

export async function updateOrder(updates: OrderUpdate[]): Promise<void> {
  if (updates.length === 0) return;
  await query(
    `update public.properties p set list_order = u.list_order, current_number = u.current_number
     from jsonb_to_recordset($1::jsonb) as u(id uuid, list_order int, current_number int)
     where p.id = u.id`,
    [JSON.stringify(updates)],
  );
}

export async function getSettings(): Promise<AppSettings | null> {
  const rows = await sql<{ settings: unknown }>`select settings from public.app_settings where id = ${SETTINGS_ROW_ID}`;
  return rows[0] ? sanitizeSettings(rows[0].settings) : null;
}

export async function putSettings(settings: AppSettings): Promise<void> {
  await sql`insert into public.app_settings (id, settings, updated_at)
    values (${SETTINGS_ROW_ID}, ${JSON.stringify(settings)}::jsonb, now())
    on conflict (id) do update set settings = excluded.settings, updated_at = now()`;
}

// ── Clients ────────────────────────────────────────────────

export interface ClientRow {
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

const CLIENT_COLUMNS = `id, slug, name, address, lat, lng, published, (pin_hash is not null) as has_pin,
  last_viewed_at::text as last_viewed_at, created_at::text as created_at`;

export const listClients = () =>
  query<ClientRow>(`select ${CLIENT_COLUMNS} from public.clients order by created_at desc`);

export async function getClientBySlug(slug: string): Promise<(ClientRow & { pin_hash: string | null }) | null> {
  const rows = await query<ClientRow & { pin_hash: string | null }>(
    `select ${CLIENT_COLUMNS}, pin_hash from public.clients where slug = $1`,
    [slug],
  );
  return rows[0] ?? null;
}

export interface NewClient {
  slug: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  pin_hash: string | null;
  published: boolean;
}

export async function insertClient(c: NewClient): Promise<ClientRow> {
  const rows = await query<ClientRow>(
    `insert into public.clients (slug, name, address, lat, lng, pin_hash, published)
     values ($1,$2,$3,$4,$5,$6,$7) returning ${CLIENT_COLUMNS}`,
    [c.slug, c.name, c.address, c.lat, c.lng, c.pin_hash, c.published],
  );
  return rows[0];
}

const CLIENT_EDITABLE = new Set(['name', 'address', 'lat', 'lng', 'pin_hash', 'published']);

export async function updateClient(id: string, fields: Record<string, unknown>): Promise<ClientRow | null> {
  const keys = Object.keys(fields).filter((k) => CLIENT_EDITABLE.has(k));
  if (keys.length === 0) return null;
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(', ');
  const rows = await query<ClientRow>(
    `update public.clients set ${sets} where id = $1 returning ${CLIENT_COLUMNS}`,
    [id, ...keys.map((k) => fields[k])],
  );
  return rows[0] ?? null;
}

export const deleteClient = (id: string) => query(`delete from public.clients where id = $1`, [id]);

export const touchLastViewed = (slug: string) =>
  query(`update public.clients set last_viewed_at = now() where slug = $1`, [slug]);

/** Removes every property row. Returns how many were deleted. */
export async function deleteAllProperties(): Promise<number> {
  const rows = await query<{ id: string }>(`delete from public.properties returning id`);
  return rows.length;
}
