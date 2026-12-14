import { useEffect, useMemo, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import { useMapInstance } from '../../hooks/useMapInstance';
import { useApplyLabelVisibility } from '../../hooks/useApplyLabelVisibility';
import { useBasemapTint } from '../../hooks/useBasemapTint';
import { MAP_STYLE_URLS } from '../../lib/map/mapStyles';
import { colorForTier, readableTextColor } from '../../lib/map/markerColors';
import { buildAddressMarkers, type AddressMarker } from '../../lib/properties/addressMarkers';
import type { PropertyRow } from '../../lib/db/types';
import type { AppSettings } from '../../lib/settings/appSettings';
import { PropertyMarkersLayer } from '../map/PropertyMarkersLayer';
import { ZoomControls } from '../map/MapControls';

export interface ClientProperty {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

interface PresentationScreenProps {
  client: ClientProperty;
  properties: PropertyRow[];
  settings: AppSettings;
}

function formatTransaction(t: { transaction_date: string | null; type: string | null }): string {
  return [t.type, t.transaction_date].filter(Boolean).join(' · ') || 'No date recorded';
}

/** Popup content is built from DOM nodes (textContent) — uploaded data is never parsed as HTML. */
function buildPopupContent(marker: AddressMarker): HTMLElement {
  const root = document.createElement('div');
  root.style.cssText = 'font: 13px var(--font-sans); color: #353E59; min-width: 180px;';
  const title = document.createElement('div');
  title.style.cssText = 'font-weight: 700; color: #000759; margin-bottom: 2px;';
  title.textContent = marker.building_name || marker.address;
  root.appendChild(title);
  if (marker.building_name) {
    const addr = document.createElement('div');
    addr.style.cssText = 'color: #7B8BBD; margin-bottom: 6px;';
    addr.textContent = marker.address;
    root.appendChild(addr);
  }
  const heading = document.createElement('div');
  heading.style.cssText = 'font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: #7B8BBD; margin: 6px 0 2px;';
  heading.textContent = `${marker.transactionCount} transaction${marker.transactionCount === 1 ? '' : 's'}`;
  root.appendChild(heading);
  for (const t of marker.transactions) {
    const line = document.createElement('div');
    line.textContent = formatTransaction(t);
    root.appendChild(line);
  }
  return root;
}

const TIER_LABELS = ['1 transaction', '2 transactions', '3 transactions', '4+ transactions'] as const;

export function PresentationScreen({ client, properties, settings }: PresentationScreenProps) {
  const { containerRef, map } = useMapInstance({
    style: MAP_STYLE_URLS[settings.mapStyleMode],
    // Open on the client's own property so they see where it sits among the listings.
    center: [client.lng, client.lat],
    zoom: settings.view?.zoom ?? 14,
  });
  const hiddenIds = useMemo(() => new Set(settings.hiddenIds), [settings.hiddenIds]);
  const markers = useMemo(() => buildAddressMarkers(properties, hiddenIds), [properties, hiddenIds]);
  const popupRef = useRef<mapboxgl.Popup | null>(null);
  const [isNarrow, setIsNarrow] = useState(() => window.matchMedia('(max-width: 760px)').matches);

  useApplyLabelVisibility(map, settings.labelVisibility);
  useBasemapTint(map);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const onChange = (e: MediaQueryListEvent) => setIsNarrow(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Client's own property: a distinct pin that is always on top of the listing markers.
  useEffect(() => {
    if (!map) return;
    const el = document.createElement('div');
    el.setAttribute('aria-label', 'Your property');
    el.style.cssText =
      'width:34px;height:34px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#000759;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.4);cursor:pointer;';
    const marker = new mapboxgl.Marker({ element: el, anchor: 'bottom-left', offset: [-6, -6] }).setLngLat([client.lng, client.lat]).addTo(map);
    el.addEventListener('click', () => showClient());
    return () => {
      marker.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, client.lng, client.lat]);

  useEffect(
    () => () => {
      popupRef.current?.remove();
    },
    [],
  );

  function showMarker(marker: AddressMarker, fly: boolean) {
    if (!map) return;
    popupRef.current?.remove();
    popupRef.current = new mapboxgl.Popup({ offset: settings.markerSize / 2 + 6, closeButton: true })
      .setLngLat([marker.lng, marker.lat])
      .setDOMContent(buildPopupContent(marker))
      .addTo(map);
    if (fly) map.flyTo({ center: [marker.lng, marker.lat], zoom: Math.max(map.getZoom(), 15) });
  }

  function showClient() {
    if (!map) return;
    popupRef.current?.remove();
    const root = document.createElement('div');
    root.style.cssText = 'font: 13px var(--font-sans); color: #353E59; min-width: 180px;';
    const title = document.createElement('div');
    title.style.cssText = 'font-weight: 700; color: #000759;';
    title.textContent = 'Your property';
    const addr = document.createElement('div');
    addr.textContent = client.address;
    root.append(title, addr);
    popupRef.current = new mapboxgl.Popup({ offset: 24, closeButton: true }).setLngLat([client.lng, client.lat]).setDOMContent(root).addTo(map);
  }

  const listRows = useMemo(
    () =>
      [...markers].sort((a, b) => {
        const an = a.current_number ?? Number.MAX_SAFE_INTEGER;
        const bn = b.current_number ?? Number.MAX_SAFE_INTEGER;
        if (an !== bn) return an - bn;
        return a.address.localeCompare(b.address, undefined, { sensitivity: 'base' });
      }),
    [markers],
  );

  const tierColors = ([1, 2, 3, 4] as const).map((t) => colorForTier(settings.markerColors, t));

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: isNarrow ? 'column' : 'row', minHeight: 0 }}>
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', minHeight: 0 }}>
        <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
        <PropertyMarkersLayer
          map={map}
          markers={markers}
          markerSize={settings.markerSize}
          markerColors={settings.markerColors}
          onMarkerClick={(m) => showMarker(m, false)}
        />
        <ZoomControls onZoomIn={() => map?.zoomIn()} onZoomOut={() => map?.zoomOut()} />
        <div
          style={{
            position: 'absolute',
            top: 16,
            left: 16,
            background: 'var(--color-white)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-md)',
            padding: '10px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--color-fg)', fontWeight: 700 }}>
            <span style={{ width: 14, height: 14, borderRadius: '50%', background: '#000759', border: '2px solid #fff', boxShadow: '0 0 0 1px var(--color-border)' }} />
            Your property
          </div>
          {TIER_LABELS.map((label, i) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--color-fg)' }}>
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  background: tierColors[i],
                  border: '2px solid #fff',
                  boxShadow: '0 0 0 1px var(--color-border)',
                }}
              />
              {label}
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          width: isNarrow ? '100%' : 340,
          maxHeight: isNarrow ? '42%' : undefined,
          flex: 'none',
          background: 'var(--color-white)',
          borderLeft: isNarrow ? undefined : '1px solid var(--color-border)',
          borderTop: isNarrow ? '1px solid var(--color-border)' : undefined,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
        }}
      >
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--color-border)' }}>
          <div style={{ fontSize: 20, fontWeight: 300, color: 'var(--color-deep-blue)' }}>
            {listRows.length} {listRows.length === 1 ? 'location' : 'locations'}
          </div>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
          <button
            type="button"
            onClick={() => {
              showClient();
              map?.flyTo({ center: [client.lng, client.lat], zoom: Math.max(map.getZoom(), 15) });
            }}
            style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', padding: '12px 16px', border: 'none', borderBottom: '2px solid var(--color-border)', background: '#FFF4F3', cursor: 'pointer', font: 'inherit' }}
          >
            <span style={{ flex: 'none', width: 26, height: 26, borderRadius: 999, background: '#000759', border: '2px solid #fff', boxShadow: '0 0 0 1px var(--color-border)' }} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--color-deep-blue)' }}>Your property</span>
              <span style={{ display: 'block', fontSize: 11.5, color: 'var(--color-fg-muted)' }}>{client.address}</span>
            </span>
          </button>
          {listRows.map((m) => {
            const fill = colorForTier(settings.markerColors, m.tier);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => showMarker(m, true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  width: '100%',
                  textAlign: 'left',
                  padding: '10px 16px',
                  border: 'none',
                  borderBottom: '1px solid var(--color-border)',
                  background: '#fff',
                  cursor: 'pointer',
                  font: 'inherit',
                }}
              >
                <span
                  style={{
                    flex: 'none',
                    width: 26,
                    height: 26,
                    borderRadius: 999,
                    background: fill,
                    color: readableTextColor(fill),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {m.current_number ?? ''}
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--color-deep-blue)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {m.building_name || m.address}
                  </span>
                  <span style={{ display: 'block', fontSize: 11.5, color: 'var(--color-fg-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {m.building_name ? `${m.address} · ` : ''}
                    {m.transactionCount > 1 ? `${m.transactionCount} transactions` : formatTransaction(m.transactions[0])}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
