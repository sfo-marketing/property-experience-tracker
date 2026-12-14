import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { CLIENT_COOKIE, sessionCookie, signClientToken } from '@/lib/server/auth';
import { clearAttempts, isRateLimited, recordFailure, requestIp } from '@/lib/server/rateLimit';
import { getClientBySlug } from '@/lib/server/repo';

export const runtime = 'nodejs';
const LIMIT = { windowMs: 15 * 60 * 1000, maxAttempts: 5 };

/** POST /api/map/[slug]/verify — checks the PIN and issues the per-slug cookie. */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let body: { pin?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  const key = `${slug}:${requestIp(request)}`;
  if (isRateLimited('pin', key, LIMIT)) {
    return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
  }
  let client;
  try {
    client = await getClientBySlug(slug);
  } catch (err) {
    // A database outage must not look like a wrong PIN.
    console.error(`[verify/${slug}]`, err);
    return NextResponse.json({ error: 'We could not check that PIN right now. Please try again shortly.' }, { status: 503 });
  }
  const submitted = String(body.pin ?? '').trim();
  const ok = !!client && client.published && !!client.pin_hash && (await bcrypt.compare(submitted, client.pin_hash));
  if (!ok) {
    recordFailure('pin', key, LIMIT);
    return NextResponse.json({ error: 'Incorrect PIN' }, { status: 401 });
  }
  clearAttempts('pin', key);
  const res = NextResponse.json({ success: true });
  const { value, ...opts } = sessionCookie(await signClientToken(slug));
  res.cookies.set(CLIENT_COOKIE, value, opts);
  return res;
}
