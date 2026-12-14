import 'server-only';
import { SignJWT, jwtVerify, type JWTPayload } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';

export const ADMIN_COOKIE = 'admin_token';
export const CLIENT_COOKIE = 'client_token';
export const SESSION_SECONDS = 60 * 60 * 8;

function secret(name: 'ADMIN_TOKEN_SECRET' | 'CLIENT_TOKEN_SECRET'): Uint8Array {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set.`);
  return new TextEncoder().encode(value);
}

async function verify(token: string, key: Uint8Array): Promise<JWTPayload | null> {
  try {
    return (await jwtVerify(token, key)).payload;
  } catch {
    return null;
  }
}

export const signAdminToken = (username: string) =>
  new SignJWT({ role: 'admin', username })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('8h')
    .sign(secret('ADMIN_TOKEN_SECRET'));

export const verifyAdminToken = (token: string) => verify(token, secret('ADMIN_TOKEN_SECRET'));

/** Route-handler guard: payload if the request has a valid admin cookie, else null. */
export async function requireAdminSession(request: NextRequest): Promise<JWTPayload | null> {
  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  return token ? verifyAdminToken(token) : null;
}

/** Server-component guard: redirects to the login page when there is no valid session. */
export async function requireAdminPage(currentPath: string): Promise<JWTPayload> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  const payload = token ? await verifyAdminToken(token) : null;
  if (!payload) redirect(`/admin/login?next=${encodeURIComponent(currentPath)}`);
  return payload;
}

export async function isAdminSession(): Promise<boolean> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  return token ? !!(await verifyAdminToken(token)) : false;
}

// Client PIN token — scoped to one slug.
export const signClientToken = (slug: string) =>
  new SignJWT({ slug }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('8h').sign(secret('CLIENT_TOKEN_SECRET'));

export const verifyClientToken = (token: string) => verify(token, secret('CLIENT_TOKEN_SECRET'));

export function sessionCookie(value: string, maxAge = SESSION_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
    value,
  };
}
