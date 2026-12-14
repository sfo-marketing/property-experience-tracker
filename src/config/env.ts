// NEXT_PUBLIC_* values must be referenced literally so Next can inline them into the browser bundle.
export interface AppConfig {
  mapboxToken: string;
  mapboxStyleUrl: string;
  appTitle: string;
  appSubtitle: string;
  baseUrl: string;
  defaultCenter: { lng: number; lat: number };
  defaultZoom: number;
}

function readNumber(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return value !== undefined && value !== "" && Number.isFinite(n)
    ? n
    : fallback;
}

export const config: AppConfig = {
  mapboxToken: process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "",
  mapboxStyleUrl:
    process.env.NEXT_PUBLIC_MAPBOX_STYLE_URL ||
    "mapbox://styles/mapbox/light-v11",
  appTitle: process.env.NEXT_PUBLIC_APP_TITLE || "Experience Tracker",
  appSubtitle:
    process.env.NEXT_PUBLIC_APP_SUBTITLE ||
    "Mikacich Klink San Francisco Neighborhood Team",
  baseUrl: process.env.NEXT_PUBLIC_BASE_URL ?? "",
  defaultCenter: {
    lng: readNumber(process.env.NEXT_PUBLIC_DEFAULT_MAP_CENTER_LNG, -79.3832),
    lat: readNumber(process.env.NEXT_PUBLIC_DEFAULT_MAP_CENTER_LAT, 43.6532),
  },
  defaultZoom: readNumber(process.env.NEXT_PUBLIC_DEFAULT_MAP_ZOOM, 12),
};
