import { NextResponse } from 'next/server';
import { adminRoute } from '@/lib/server/adminRoute';
import { updateProperty } from '@/lib/server/repo';

export const runtime = 'nodejs';

export const PATCH = adminRoute<{ id: string }>(async (request, { params }) => {
  const { id } = await params;
  await updateProperty(id, await request.json());
  return NextResponse.json({ success: true });
});
