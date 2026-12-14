import { config } from '../../config/env';

export interface GeocodeResult {
  address: string;
  lat: number;
  lng: number;
}

/** Mapbox forward geocoding (public token). Biased toward the configured default center. */
export async function geocodeAddress(query: string, signal?: AbortSignal): Promise<GeocodeResult[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const url = new URL(`https://api.mapbox.com/search/geocode/v6/forward`);
  url.searchParams.set('q', q);
  url.searchParams.set('access_token', config.mapboxToken);
  url.searchParams.set('limit', '5');
  url.searchParams.set('proximity', `${config.defaultCenter.lng},${config.defaultCenter.lat}`);
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('Address search failed');
  const data = (await res.json()) as {
    features?: { properties?: { full_address?: string; name?: string }; geometry?: { coordinates?: [number, number] } }[];
  };
  return (data.features ?? []).flatMap((f) => {
    const c = f.geometry?.coordinates;
    const address = f.properties?.full_address ?? f.properties?.name;
    return c && address ? [{ address, lng: c[0], lat: c[1] }] : [];
  });
}
