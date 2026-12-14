import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { ADMIN_COOKIE, sessionCookie, signAdminToken } from '@/lib/server/auth';
import { clearAttempts, isRateLimited, recordFailure, requestIp } from '@/lib/server/rateLimit';

export const runtime = 'nodejs';
const LIMIT = { windowMs: 15 * 60 * 1000, maxAttempts: 5 };

/** POST /api/admin/login — single env-configured credential. */
export async function POST(request: Request) {
  const { ADMIN_USERNAME, ADMIN_PASSWORD_HASH } = process.env;
  if (!ADMIN_USERNAME || !ADMIN_PASSWORD_HASH || !process.env.ADMIN_TOKEN_SECRET) {
    console.error('[admin/login] ADMIN_USERNAME / ADMIN_PASSWORD_HASH / ADMIN_TOKEN_SECRET not set.');
    return NextResponse.json({ error: 'Admin login is not configured.' }, { status: 503 });
  }
  let body: { username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  const key = requestIp(request);
  if (isRateLimited('admin-login', key, LIMIT)) {
    return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
  }
  const okUser = typeof body.username === 'string' && body.username === ADMIN_USERNAME;
  const okPass = typeof body.password === 'string' && (await bcrypt.compare(body.password, ADMIN_PASSWORD_HASH));
  if (!okUser || !okPass) {
    recordFailure('admin-login', key, LIMIT);
    return NextResponse.json({ error: 'Invalid username or password.' }, { status: 401 });
  }
  clearAttempts('admin-login', key);
  const res = NextResponse.json({ success: true });
  const { value, ...opts } = sessionCookie(await signAdminToken(ADMIN_USERNAME));
  res.cookies.set(ADMIN_COOKIE, value, opts);
  return res;
}
