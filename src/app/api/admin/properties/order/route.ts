import { NextResponse } from 'next/server';
import { adminRoute } from '@/lib/server/adminRoute';
import { updateOrder } from '@/lib/server/repo';

export const runtime = 'nodejs';

export const POST = adminRoute(async (request) => {
  const updates = await request.json();
  if (!Array.isArray(updates)) return NextResponse.json({ error: 'Expected an array' }, { status: 400 });
  await updateOrder(updates);
  return NextResponse.json({ success: true });
});
