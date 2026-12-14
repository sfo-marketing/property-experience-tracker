import { describe, expect, it, vi } from 'vitest';
import type { Map as MapboxMap } from 'mapbox-gl';
import { applyBasemapTint, PARK_COLOR } from './basemapTint';

describe('applyBasemapTint', () => {
  it('recolors water fills and waterway lines only', () => {
    const setPaintProperty = vi.fn();
    const map = {
      getStyle: () => ({
        layers: [
          { id: 'water', type: 'fill', 'source-layer': 'water' },
          { id: 'waterway', type: 'line', 'source-layer': 'waterway' },
          { id: 'water-label', type: 'symbol', 'source-layer': 'natural_label' },
          { id: 'land', type: 'background' },
        ],
      }),
      setPaintProperty,
    } as unknown as MapboxMap;

    applyBasemapTint(map, '#123456');

    expect(setPaintProperty.mock.calls).toEqual([
      ['water', 'fill-color', '#123456'],
      ['waterway', 'line-color', '#123456'],
    ]);
  });

  it('tints only green landuse classes and does not nest when re-applied', () => {
    let fill: unknown = '#eeeeee';
    const map = {
      getStyle: () => ({ layers: [{ id: 'landuse', type: 'fill', 'source-layer': 'landuse' }] }),
      getPaintProperty: () => fill,
      setPaintProperty: (_id: string, _prop: string, value: unknown) => {
        fill = value;
      },
    } as unknown as MapboxMap;

    applyBasemapTint(map, '#123456');
    applyBasemapTint(map, '#123456');

    expect(fill).toEqual(['match', ['get', 'class'], expect.arrayContaining(['park']), PARK_COLOR, '#eeeeee']);
  });
});
