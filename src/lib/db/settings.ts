import { api } from './http';
import { sanitizeSettings, type AppSettings } from '../settings/appSettings';

/** Loads the Admin-saved settings; null when none have been saved yet. */
export async function fetchSettings(): Promise<AppSettings | null> {
  const { settings } = await api<{ settings: unknown }>('/api/admin/settings');
  return settings ? sanitizeSettings(settings) : null;
}

/** Saves the single shared settings row read by every client map. */
export async function saveSettings(settings: AppSettings): Promise<void> {
  await api('/api/admin/settings', { method: 'PUT', json: settings });
}
