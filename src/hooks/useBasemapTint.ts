import { useEffect } from 'react';
import type { Map as MapboxMap } from 'mapbox-gl';
import { applyBasemapTint, WATER_COLOR_SCREEN } from '../lib/map/basemapTint';

/** Keeps the on-screen water and park tints applied, including after a basemap style switch. */
export function useBasemapTint(map: MapboxMap | null) {
  useEffect(() => {
    if (!map) return;
    const apply = () => {
      try {
        applyBasemapTint(map, WATER_COLOR_SCREEN);
      } catch {
        /* style still loading; 'style.load' will apply it */
      }
    };
    // Not gated on isStyleLoaded(): it reports false while tiles load or just after another
    // layer edit (e.g. label toggles), which silently skipped the tint on first render.
    apply();
    map.on('style.load', apply);
    return () => {
      try {
        map.off('style.load', apply);
      } catch {
        /* map already removed */
      }
    };
  }, [map]);
}
