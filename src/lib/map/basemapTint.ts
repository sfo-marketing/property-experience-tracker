import type { Map as MapboxMap } from 'mapbox-gl';

/** Colliers light blue, on-screen (RGB) value. */
export const WATER_COLOR_SCREEN = '#618ac7';
/** Colliers light blue, print (CMYK-matched) value used for the PDF basemap. */
export const WATER_COLOR_PRINT = '#659ad2';

/** Tint (25% strength) of Colliers green #2AB6A9, used for parks on screen and in print. */
export const PARK_COLOR = '#caedea';

const GREEN_CLASSES = ['park', 'grass', 'pitch', 'wood', 'scrub'];

/**
 * The `landuse` layer also draws airports, sand, residential etc., so only green classes are
 * recolored and the style's own color is kept for the rest (also on repeat application).
 */
function applyParkTint(map: MapboxMap, layerId: string): void {
  const current: unknown = map.getPaintProperty(layerId, 'fill-color');
  const original =
    Array.isArray(current) && current[0] === 'match' && current[3] === PARK_COLOR ? current[4] : current;
  map.setPaintProperty(layerId, 'fill-color', [
    'match',
    ['get', 'class'],
    GREEN_CLASSES,
    PARK_COLOR,
    original ?? 'rgba(0,0,0,0)',
  ]);
}

/**
 * Brand-tints the basemap: parks green, and water bodies (fill) and rivers/streams (line). Matched by Streets v8
 * source-layer, so styles without vector water (satellite imagery) are untouched.
 */
export function applyBasemapTint(map: MapboxMap, waterColor: string): void {
  for (const layer of map.getStyle()?.layers ?? []) {
    const sourceLayer = (layer as { 'source-layer'?: string })['source-layer'];
    if (layer.type === 'fill' && sourceLayer === 'water') {
      map.setPaintProperty(layer.id, 'fill-color', waterColor);
    } else if (layer.type === 'line' && sourceLayer === 'waterway') {
      map.setPaintProperty(layer.id, 'line-color', waterColor);
    } else if (layer.type === 'fill' && sourceLayer === 'landuse') {
      applyParkTint(map, layer.id);
    } else if (layer.type === 'fill' && layer.id === 'national-park') {
      map.setPaintProperty(layer.id, 'fill-color', PARK_COLOR);
    }
  }
}
