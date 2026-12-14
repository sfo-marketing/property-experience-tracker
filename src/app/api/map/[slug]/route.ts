import { NextResponse, type NextRequest } from 'next/server';
import { CLIENT_COOKIE, requireAdminSession, verifyClientToken } from '@/lib/server/auth';
import { getClientBySlug, getSettings, listProperties, touchLastViewed } from '@/lib/server/repo';
import { DEFAULT_APP_SETTINGS } from '@/lib/settings/appSettings';

export const runtime = 'nodejs';

/**
 * GET /api/map/[slug] — the client map payload. Unpublished clients 404 for everyone but Admin.
 * With a PIN set, the payload is served only with a valid per-slug cookie (or an Admin session).
 * The PIN gate is a courtesy, not protection for confidential data.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const client = await getClientBySlug(slug);
    const isAdmin = !!(await requireAdminSession(request));
    if (!client || (!client.published && !isAdmin)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    if (client.has_pin && !isAdmin) {
      const token = request.cookies.get(CLIENT_COOKIE)?.value;
      const payload = token ? await verifyClientToken(token) : null;
      if (payload?.slug !== slug) {
        return NextResponse.json({ error: 'PIN required', pinRequired: true, name: client.name }, { status: 401 });
      }
    }

    const [properties, settings] = await Promise.all([listProperties(), getSettings()]);
    if (!isAdmin) touchLastViewed(slug).catch((e) => console.error('last_viewed_at update failed:', e));

    const { pin_hash: _omit, has_pin: _hasPin, ...publicClient } = client;
    void _omit;
    void _hasPin;
    return NextResponse.json({
      client: { name: publicClient.name, address: publicClient.address, lat: publicClient.lat, lng: publicClient.lng },
      properties,
      settings: settings ?? DEFAULT_APP_SETTINGS,
    });
  } catch (err) {
    console.error(`[map/${slug}]`, err);
    return NextResponse.json({ error: 'This map is unavailable right now.' }, { status: 503 });
  }
}
