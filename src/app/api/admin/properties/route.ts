import { NextResponse } from 'next/server';
import { adminRoute } from '@/lib/server/adminRoute';
import { deleteAllProperties, insertProperties, listProperties } from '@/lib/server/repo';

export const runtime = 'nodejs';

export const GET = adminRoute(async () => NextResponse.json(await listProperties()));

export const POST = adminRoute(async (request) => {
  const rows = await request.json();
  if (!Array.isArray(rows)) return NextResponse.json({ error: 'Expected an array' }, { status: 400 });
  return NextResponse.json(await insertProperties(rows));
});

export const DELETE = adminRoute(async () => NextResponse.json({ deleted: await deleteAllProperties() }));
