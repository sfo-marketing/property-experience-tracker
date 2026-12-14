import { useEffect, useMemo, useRef, useState } from 'react';
import { useMapInstance } from '../../hooks/useMapInstance';
import { useBoundsBox } from '../../hooks/useBoundsBox';
import { useInBoundsProperties } from '../../hooks/useInBoundsProperties';
import { useRenumber } from '../../hooks/useRenumber';
import { useApplyLabelVisibility } from '../../hooks/useApplyLabelVisibility';
import { useBasemapTint } from '../../hooks/useBasemapTint';
import { clearNumbering, hasManualOverride, type OrderChange } from '../../lib/numbering/numbering';
import { geoPolygonToBbox } from '../../lib/geometry/boundsToPolygon';
import { captureExportBasemap } from '../../lib/export/captureBasemap';
import { buildExportPdf, downloadPdf, exportErrorMessage } from '../../lib/export/pdfExport';
import { MAP_STYLE_URLS, type MapStyleMode } from '../../lib/map/mapStyles';
import { partitionByVisibility } from '../../lib/properties/visibility';
import { buildAddressMarkers, countTransactionsByAddress } from '../../lib/properties/addressMarkers';
import { normalizeAddress } from '../../lib/matching/addressMatch';
import { tierForCount } from '../../lib/map/markerColors';
import type { AppSettings, SavedMapView } from '../../lib/settings/appSettings';
import type { PropertyRow } from '../../lib/db/types';
import { PrintBoundsOverlay } from './PrintBoundsOverlay';
import { PaperSizeToggle, PanningIndicator, RenumberButton, ClearNumberingButton, ZoomControls } from './MapControls';
import { MapSettingsPanel } from './MapSettingsPanel';
import { PropertyMarkersLayer } from './PropertyMarkersLayer';
import { TemplatePanel } from './TemplatePanel';
import { TemplatePreview } from './TemplatePreview';
import { loadTemplateAssets } from '../../lib/export/templatePdf';
import { RenumberConfirmModal } from './RenumberConfirmModal';
import { PropertyListPanel } from '../list/PropertyListPanel';
import { ExportModal, type ExportStep } from '../export/ExportModal';

interface MapWorkspaceScreenProps {
  properties: PropertyRow[];
  hiddenIds: ReadonlySet<string>;
  supersededDuplicateIds: ReadonlySet<string>;
  onToggleHidden: (id: string) => void;
  onApplyOrderUpdates: (updates: OrderChange[]) => void;
  settings: AppSettings;
  onSettingsChange: (patch: Partial<AppSettings>) => void;
  registerViewCapture: (fn: (() => SavedMapView | null) | null) => void;
}

type ExportState = { status: 'closed' } | { status: 'running'; step: ExportStep } | { status: 'done' } | { status: 'error'; message: string };

export function MapWorkspaceScreen({
  properties,
  hiddenIds,
  supersededDuplicateIds,
  onToggleHidden,
  onApplyOrderUpdates,
  settings,
  onSettingsChange,
  registerViewCapture,
}: MapWorkspaceScreenProps) {
  const { containerRef, map, isInteracting } = useMapInstance({
    style: MAP_STYLE_URLS[settings.mapStyleMode],
    center: settings.view ? [settings.view.lng, settings.view.lat] : undefined,
    zoom: settings.view?.zoom,
  });
  const { paper, rect, boundsPolygon, setPaperSize, onBoxMouseDown, onResizeMouseDown } = useBoundsBox(
    containerRef,
    map,
    { paper: settings.paper, anchorFrac: settings.boundsAnchorFrac, scaleFrac: settings.boundsScaleFrac },
    (s) =>
      onSettingsChange({ paper: s.paper, boundsAnchorFrac: s.anchorFrac, boundsScaleFrac: s.scaleFrac }),
  );
  // One marker per address; hidden older duplicates still count toward its color tier.
  const markers = useMemo(() => buildAddressMarkers(properties, hiddenIds), [properties, hiddenIds]);
  const transactionCounts = useMemo(() => countTransactionsByAddress(properties), [properties]);
  const inBoundsRows = useInBoundsProperties(properties, boundsPolygon);
  const { visible: visibleInBounds, hidden: hiddenInBounds } = useMemo(
    () => partitionByVisibility(inBoundsRows, hiddenIds),
    [inBoundsRows, hiddenIds],
  );
  const inBoundsIds = useMemo(() => new Set(visibleInBounds.map((r) => r.id)), [visibleInBounds]);
  const { listRows, showConfirm, onRenumberClick, confirmRenumber, cancelRenumber, onDragEnd } = useRenumber(
    visibleInBounds,
    onApplyOrderUpdates,
  );
  const numberingChanges = useMemo(() => clearNumbering(properties), [properties]);
  const [exportState, setExportState] = useState<ExportState>({ status: 'closed' });
  const { mapStyleMode, markerSize, markerColors, labelVisibility, template } = settings;
  useApplyLabelVisibility(map, labelVisibility);
  useBasemapTint(map);

  // Let Save capture the current framing as the Presentation View's opening view.
  useEffect(() => {
    if (!map) return;
    registerViewCapture(() => {
      const c = map.getCenter();
      return { lng: c.lng, lat: c.lat, zoom: map.getZoom() };
    });
    return () => registerViewCapture(null);
  }, [map, registerViewCapture]);

  // Map already initializes with MAP_STYLE_URLS.standard (see useMapInstance) —
  // skip the first run so toggling the satellite switch doesn't redundantly
  // reload the same style the map already has on mount.
  const isFirstStyleRun = useRef(true);
  useEffect(() => {
    if (!map) return;
    if (isFirstStyleRun.current) {
      isFirstStyleRun.current = false;
      return;
    }
    map.setStyle(MAP_STYLE_URLS[mapStyleMode]);
  }, [map, mapStyleMode]);

  async function handleExportClick() {
    if (!map || !boundsPolygon || listRows.length === 0) return;
    setExportState({ status: 'running', step: 'fetching-basemap' });
    try {
      const bbox = geoPolygonToBbox(boundsPolygon);
      const basemapBytes = await captureExportBasemap({
        bbox,
        paper,
        styleUrl: MAP_STYLE_URLS[mapStyleMode],
        labelVisibility,
      });
      const bytes = await buildExportPdf({
        properties: listRows.map((r) => ({
          lat: r.lat,
          lng: r.lng,
          current_number: r.current_number ?? 0,
          tier: tierForCount(transactionCounts.get(normalizeAddress(r.address)) ?? 1),
        })),
        markerColors,
        template: template.enabled ? { settings: template, assets: await loadTemplateAssets() } : undefined,
        bbox,
        paper,
        basemapBytes,
        onStep: (step) => setExportState({ status: 'running', step }),
      });
      downloadPdf(bytes, `property-map-${paper}.pdf`);
      setExportState({ status: 'done' });
    } catch (err) {
      setExportState({ status: 'error', message: exportErrorMessage(err) });
    }
  }

  return (
    <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
        <PropertyMarkersLayer
          map={map}
          markers={markers}
          inBoundsIds={inBoundsIds}
          markerSize={markerSize}
          markerColors={markerColors}
        />

        <PrintBoundsOverlay
          rect={rect}
          paper={paper}
          onBoxMouseDown={onBoxMouseDown}
          onResizeMouseDown={onResizeMouseDown}
        >
          {template.enabled && <TemplatePreview paper={paper} template={template} markerColors={markerColors} />}
        </PrintBoundsOverlay>

        <ZoomControls onZoomIn={() => map?.zoomIn()} onZoomOut={() => map?.zoomOut()} />
        <PaperSizeToggle paper={paper} onChange={setPaperSize} />
        <div style={{ position: 'absolute', top: 20, right: 20, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <TemplatePanel template={template} onChange={(next) => onSettingsChange({ template: next })} />
          <MapSettingsPanel
            mapStyleMode={mapStyleMode}
            onMapStyleModeChange={(mode: MapStyleMode) => onSettingsChange({ mapStyleMode: mode })}
            markerSize={markerSize}
            onMarkerSizeChange={(size) => onSettingsChange({ markerSize: size })}
            markerColors={markerColors}
            onMarkerColorsChange={(colors) => onSettingsChange({ markerColors: colors })}
            labelVisibility={labelVisibility}
            onLabelCategoryChange={(category, visible) =>
              onSettingsChange({ labelVisibility: { ...labelVisibility, [category]: visible } })
            }
          />
          {numberingChanges.length > 0 && (
            <ClearNumberingButton disabled={isInteracting} onClear={() => onApplyOrderUpdates(numberingChanges)} />
          )}
          <RenumberButton
            disabled={isInteracting}
            hasManualOverride={hasManualOverride(visibleInBounds)}
            onClick={onRenumberClick}
          />
        </div>
        <PanningIndicator visible={isInteracting} />
      </div>

      <PropertyListPanel
        listRows={listRows}
        hiddenInBoundsRows={hiddenInBounds}
        supersededDuplicateIds={supersededDuplicateIds}
        onDragEnd={onDragEnd}
        onToggleHidden={onToggleHidden}
        onExportClick={handleExportClick}
      />

      {showConfirm && <RenumberConfirmModal onCancel={cancelRenumber} onConfirm={confirmRenumber} />}

      {exportState.status !== 'closed' && (
        <ExportModal
          status={exportState.status === 'running' ? 'running' : exportState.status}
          step={exportState.status === 'running' ? exportState.step : 'fetching-basemap'}
          paper={paper}
          pointCount={listRows.length}
          errorMessage={exportState.status === 'error' ? exportState.message : undefined}
          onClose={() => setExportState({ status: 'closed' })}
        />
      )}
    </div>
  );
}
