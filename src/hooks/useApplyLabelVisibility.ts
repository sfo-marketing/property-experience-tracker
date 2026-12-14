import { useEffect } from 'react';
import type { Map as MapboxMap } from 'mapbox-gl';
import { applyLabelVisibility, type LabelVisibility } from '../lib/map/applyLabelVisibility';

/**
 * Applies POI / building / street label visibility to the map. Re-applies on
 * every 'style.load' (switching basemap style rebuilds the layer list, and the
 * matched layer ids can differ between styles) and whenever the value changes.
 */
export function useApplyLabelVisibility(map: MapboxMap | null, visibility: LabelVisibility) {
  const { poi, building, road } = visibility;
  useEffect(() => {
    if (!map) return;
    const apply = () => applyLabelVisibility(map, { poi, building, road });
    if (map.isStyleLoaded()) apply();
    map.on('style.load', apply);
    return () => {
      try {
        map.off('style.load', apply);
      } catch {
        /* map already removed */
      }
    };
  }, [map, poi, building, road]);
}
