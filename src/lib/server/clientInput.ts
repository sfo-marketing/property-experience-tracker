import 'server-only';
import slugify from 'slugify';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';

export const makeSlug = (name: string) =>
  `${slugify(name, { lower: true, strict: true }) || 'client'}-${randomBytes(2).toString('hex')}`;

export const hashPin = (pin: string) => bcrypt.hash(pin, 10);

/** PIN is optional; when given it must be 4–12 digits. Returns an error message or null. */
export function pinError(pin: unknown): string | null {
  if (pin == null || pin === '') return null;
  return typeof pin === 'string' && /^\d{4,12}$/.test(pin) ? null : 'PIN must be 4–12 digits.';
}

export function coordsValid(lat: unknown, lng: unknown): boolean {
  return typeof lat === 'number' && typeof lng === 'number' && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}
