import { NextResponse } from 'next/server';
import { adminRoute } from '@/lib/server/adminRoute';
import { coordsValid, hashPin, pinError } from '@/lib/server/clientInput';
import { deleteClient, updateClient } from '@/lib/server/repo';

export const runtime = 'nodejs';

/** PATCH body: any of name, address, lat+lng, published, and pin (string sets, null/"" clears). */
export const PATCH = adminRoute<{ id: string }>(async (request, { params }) => {
  const { id } = await params;
  const b = await request.json();
  const fields: Record<string, unknown> = {};
  if (typeof b.name === 'string' && b.name.trim()) fields.name = b.name.trim();
  if (typeof b.address === 'string' && b.address.trim()) fields.address = b.address.trim();
  if (b.lat !== undefined || b.lng !== undefined) {
    if (!coordsValid(b.lat, b.lng)) return NextResponse.json({ error: 'Invalid coordinates.' }, { status: 400 });
    fields.lat = b.lat;
    fields.lng = b.lng;
  }
  if (typeof b.published === 'boolean') fields.published = b.published;
  if ('pin' in b) {
    const pe = pinError(b.pin);
    if (pe) return NextResponse.json({ error: pe }, { status: 400 });
    fields.pin_hash = b.pin ? await hashPin(b.pin) : null;
  }
  const client = await updateClient(id, fields);
  return client ? NextResponse.json(client) : NextResponse.json({ error: 'Not found' }, { status: 404 });
});

export const DELETE = adminRoute<{ id: string }>(async (_request, { params }) => {
  await deleteClient((await params).id);
  return NextResponse.json({ success: true });
});
