import { NextResponse } from 'next/server';
import { adminRoute } from '@/lib/server/adminRoute';
import { coordsValid, hashPin, makeSlug, pinError } from '@/lib/server/clientInput';
import { insertClient, listClients } from '@/lib/server/repo';

export const runtime = 'nodejs';

export const GET = adminRoute(async () => NextResponse.json(await listClients()));

export const POST = adminRoute(async (request) => {
  const b = await request.json();
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const address = typeof b.address === 'string' ? b.address.trim() : '';
  if (!name || !address) return NextResponse.json({ error: 'Name and address are required.' }, { status: 400 });
  if (!coordsValid(b.lat, b.lng)) return NextResponse.json({ error: 'A located address is required.' }, { status: 400 });
  const pe = pinError(b.pin);
  if (pe) return NextResponse.json({ error: pe }, { status: 400 });
  const client = await insertClient({
    slug: makeSlug(name),
    name,
    address,
    lat: b.lat,
    lng: b.lng,
    pin_hash: b.pin ? await hashPin(b.pin) : null,
    published: b.published !== false,
  });
  return NextResponse.json(client, { status: 201 });
});
