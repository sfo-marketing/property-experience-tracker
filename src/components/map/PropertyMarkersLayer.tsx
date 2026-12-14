import { useEffect, useRef } from 'react';
import type { Map as MapboxMap, GeoJSONSource, MapMouseEvent } from 'mapbox-gl';
import type { AddressMarker } from '../../lib/properties/addressMarkers';
import { readableTextColor, type MarkerColors } from '../../lib/map/markerColors';
import {
  PROPERTY_MARKERS_CIRCLE_LAYER_ID,
  PROPERTY_MARKERS_NUMBER_LAYER_ID,
  PROPERTY_MARKERS_SOURCE_ID,
} from '../../lib/map/propertyMarkerLayers';

const SOURCE_ID = PROPERTY_MARKERS_SOURCE_ID;
const CIRCLE_LAYER_ID = PROPERTY_MARKERS_CIRCLE_LAYER_ID;
const NUMBER_LABEL_LAYER_ID = PROPERTY_MARKERS_NUMBER_LAYER_ID;

// Out-of-bounds pins (Print View) are dimmed with opacity rather than a grey
// color, so the tier colors keep their meaning everywhere on the map.
const OUT_OF_BOUNDS_OPACITY = 0.4;

interface PropertyMarkersLayerProps {
  map: MapboxMap | null;
  /** One marker per address (see buildAddressMarkers). */
  markers: AddressMarker[];
  /**
   * Marker ids inside the print bounds. Omit to draw every marker at full
   * strength (Presentation View has no bounds box).
   */
  inBoundsIds?: ReadonlySet<string>;
  markerSize: number; // px diameter
  markerColors: MarkerColors;
  onMarkerClick?: (marker: AddressMarker) => void;
}

/**
 * Mapbox's Map methods (getLayer, setPaintProperty, ...) read internal state
 * that's torn down synchronously by map.remove(). When a parent component
 * unmounts, its own cleanup (which calls map.remove() in useMapInstance) and
 * this component's cleanup both fire in the same passive-effects flush —
 * React doesn't guarantee which runs first across sibling/parent fibers, and
 * empirically the map can already be destroyed by the time this runs. Once
 * the map itself is gone there's nothing left to clean up, so these calls
 * are just no-ops at that point — swallow the error rather than crash.
 */
function safely(fn: () => void) {
  try {
    fn();
  } catch {
    // map was already removed; nothing to do
  }
}

function toFeatureCollection(markers: AddressMarker[], inBoundsIds: ReadonlySet<string> | undefined) {
  return {
    type: 'FeatureCollection' as const,
    features: markers.map((m) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [m.lng, m.lat] },
      properties: {
        id: m.id,
        tier: m.tier,
        count: m.transactionCount,
        numbered: m.current_number != null,
        current_number: m.current_number ?? '',
        inBounds: inBoundsIds ? inBoundsIds.has(m.id) : true,
        address: m.address,
      },
    })),
  };
}

function circleColorExpression(colors: MarkerColors) {
  return ['match', ['get', 'tier'], 1, colors.one, 2, colors.two, 3, colors.three, colors.fourPlus] as never;
}

function textColorExpression(colors: MarkerColors) {
  return [
    'match',
    ['get', 'tier'],
    1,
    readableTextColor(colors.one),
    2,
    readableTextColor(colors.two),
    3,
    readableTextColor(colors.three),
    readableTextColor(colors.fourPlus),
  ] as never;
}

const CIRCLE_OPACITY = ['case', ['get', 'inBounds'], 1, OUT_OF_BOUNDS_OPACITY] as never;

export function PropertyMarkersLayer({
  map,
  markers,
  inBoundsIds,
  markerSize,
  markerColors,
  onMarkerClick,
}: PropertyMarkersLayerProps) {
  // addLayers (called from the 'style.load' listener, possibly long after this
  // render) always needs the *current* data/size/colors, not whatever was in
  // scope when the listener was attached — a ref keeps that read live.
  const latest = useRef({ markers, inBoundsIds, markerSize, markerColors, onMarkerClick });
  latest.current = { markers, inBoundsIds, markerSize, markerColors, onMarkerClick };

  // Re-added on every 'style.load' (not just once) — switching map style
  // (e.g. the satellite toggle) wipes all custom sources/layers via setStyle().
  useEffect(() => {
    if (!map) return;

    function addLayers() {
      if (!map || map.getSource(SOURCE_ID)) return;
      const { markers: ms, inBoundsIds: ids, markerSize: size, markerColors: colors } = latest.current;
      map.addSource(SOURCE_ID, { type: 'geojson', data: toFeatureCollection(ms, ids) });

      map.addLayer({
        id: CIRCLE_LAYER_ID,
        type: 'circle',
        source: SOURCE_ID,
        paint: {
          'circle-radius': size / 2,
          'circle-color': circleColorExpression(colors),
          'circle-opacity': CIRCLE_OPACITY,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
          'circle-stroke-opacity': CIRCLE_OPACITY,
        },
      });

      map.addLayer({
        id: NUMBER_LABEL_LAYER_ID,
        type: 'symbol',
        source: SOURCE_ID,
        filter: ['==', ['get', 'numbered'], true],
        layout: {
          'text-field': ['get', 'current_number'],
          'text-size': Math.max(9, size * 0.42),
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
          'text-allow-overlap': true,
        },
        paint: {
          'text-color': textColorExpression(colors),
          'text-opacity': CIRCLE_OPACITY,
        },
      });
    }

    function handleClick(e: MapMouseEvent) {
      const handler = latest.current.onMarkerClick;
      if (!handler) return;
      const feature = map?.queryRenderedFeatures(e.point, { layers: [CIRCLE_LAYER_ID] })[0];
      const id = feature?.properties?.id as string | undefined;
      const marker = id ? latest.current.markers.find((m) => m.id === id) : undefined;
      if (marker) handler(marker);
    }
    const setPointer = () => {
      if (latest.current.onMarkerClick && map) map.getCanvas().style.cursor = 'pointer';
    };
    const clearPointer = () => {
      if (map) map.getCanvas().style.cursor = '';
    };

    if (map.isStyleLoaded()) addLayers();
    map.on('style.load', addLayers);
    map.on('click', handleClick);
    map.on('mouseenter', CIRCLE_LAYER_ID, setPointer);
    map.on('mouseleave', CIRCLE_LAYER_ID, clearPointer);

    return () => {
      safely(() => map.off('style.load', addLayers));
      safely(() => map.off('click', handleClick));
      safely(() => map.off('mouseenter', CIRCLE_LAYER_ID, setPointer));
      safely(() => map.off('mouseleave', CIRCLE_LAYER_ID, clearPointer));
      safely(() => {
        if (map.getLayer(NUMBER_LABEL_LAYER_ID)) map.removeLayer(NUMBER_LABEL_LAYER_ID);
      });
      safely(() => {
        if (map.getLayer(CIRCLE_LAYER_ID)) map.removeLayer(CIRCLE_LAYER_ID);
      });
      safely(() => {
        if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);
      });
    };
    // Layer creation should only re-run when the map instance changes; the
    // effects below handle live size/color/data updates without recreating layers.
  }, [map]);

  // Live-update paint properties on existing layers rather than recreating
  // them on every size/color tweak (keeps slider/color-picker dragging smooth).
  useEffect(() => {
    if (!map) return;
    safely(() => {
      if (!map.getLayer(CIRCLE_LAYER_ID)) return;
      map.setPaintProperty(CIRCLE_LAYER_ID, 'circle-radius', markerSize / 2);
      map.setPaintProperty(CIRCLE_LAYER_ID, 'circle-color', circleColorExpression(markerColors));
      if (map.getLayer(NUMBER_LABEL_LAYER_ID)) {
        map.setLayoutProperty(NUMBER_LABEL_LAYER_ID, 'text-size', Math.max(9, markerSize * 0.42));
        map.setPaintProperty(NUMBER_LABEL_LAYER_ID, 'text-color', textColorExpression(markerColors));
      }
    });
  }, [map, markerSize, markerColors]);

  // Keep the source data in sync with live marker/bounds changes.
  useEffect(() => {
    if (!map) return;
    safely(() => {
      const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
      source?.setData(toFeatureCollection(markers, inBoundsIds));
    });
  }, [map, markers, inBoundsIds]);

  return null;
}
