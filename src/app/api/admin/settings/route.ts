import { NextResponse } from 'next/server';
import { adminRoute } from '@/lib/server/adminRoute';
import { getSettings, putSettings } from '@/lib/server/repo';
import { sanitizeSettings } from '@/lib/settings/appSettings';

export const runtime = 'nodejs';

export const GET = adminRoute(async () => NextResponse.json({ settings: await getSettings() }));

export const PUT = adminRoute(async (request) => {
  await putSettings(sanitizeSettings(await request.json()));
  return NextResponse.json({ success: true });
});
