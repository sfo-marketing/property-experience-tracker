import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { requireAdminSession } from './auth';

type Ctx<P> = { params: Promise<P> };

/** Wraps an admin-only handler: 401 without a valid session, 500 (logged) on unexpected errors. */
export function adminRoute<P = Record<string, never>>(
  handler: (request: NextRequest, ctx: Ctx<P>) => Promise<Response>,
) {
  return async (request: NextRequest, ctx: Ctx<P>) => {
    if (!(await requireAdminSession(request))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
      return await handler(request, ctx);
    } catch (err) {
      console.error(`[${request.method} ${request.nextUrl.pathname}]`, err);
      return NextResponse.json({ error: 'Request failed' }, { status: 500 });
    }
  };
}
