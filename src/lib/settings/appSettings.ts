import { DEFAULT_LABEL_VISIBILITY, type LabelVisibility } from '../map/applyLabelVisibility';
import { DEFAULT_MARKER_COLORS, isHexColor, normalizeHex, type MarkerColors } from '../map/markerColors';
import type { MapStyleMode } from '../map/mapStyles';
import { DEFAULT_BOUNDS_STATE } from '../geometry/boundsBox';
import type { PaperSize } from '../../types/domain';
import { DEFAULT_BAR_COLOR, FONT_WEIGHTS, type FontWeight, type PrintTemplate } from '../export/template';
import { config } from '../../config/env';

export const SETTINGS_ROW_ID = 'default';
export const SETTINGS_VERSION = 1;

export const MARKER_SIZE_MIN = 8;
export const MARKER_SIZE_MAX = 48;
export const DEFAULT_MARKER_SIZE = 24;

export interface SavedMapView {
  lng: number;
  lat: number;
  zoom: number;
}

/**
 * Everything the Admin saves and the client-facing Presentation View reads.
 * Stored as one JSON blob in Neon (`app_settings`), so it is shared across
 * devices; unknown/invalid fields fall back to defaults when loading.
 */
export interface AppSettings {
  version: number;
  mapStyleMode: MapStyleMode;
  markerSize: number;
  markerColors: MarkerColors;
  labelVisibility: LabelVisibility;
  /** Print View only: paper size and the print-bounds box position/scale. */
  paper: PaperSize;
  boundsAnchorFrac: { x: number; y: number };
  boundsScaleFrac: number;
  /** Print View page template (title, subtitle bar, legend, logo). */
  template: PrintTemplate;
  /** Map framing captured on Save; the Presentation View opens here. Null → fit to markers. */
  view: SavedMapView | null;
  /** Properties hidden from the map/list/export. */
  hiddenIds: string[];
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  version: SETTINGS_VERSION,
  mapStyleMode: 'standard',
  markerSize: DEFAULT_MARKER_SIZE,
  markerColors: DEFAULT_MARKER_COLORS,
  labelVisibility: DEFAULT_LABEL_VISIBILITY,
  paper: DEFAULT_BOUNDS_STATE.paper,
  boundsAnchorFrac: DEFAULT_BOUNDS_STATE.anchorFrac,
  boundsScaleFrac: DEFAULT_BOUNDS_STATE.scaleFrac,
  template: {
    enabled: true,
    title: 'Team Transaction\nExperience',
    titleWeight: 700,
    subtitle: config.appSubtitle,
    subtitleWeight: 400,
    barColor: DEFAULT_BAR_COLOR,
  },
  view: null,
  hiddenIds: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

function color(value: unknown, fallback: string): string {
  return isHexColor(value) ? normalizeHex(value) : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function text(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value.slice(0, 120) : fallback;
}

function weight(value: unknown, fallback: FontWeight): FontWeight {
  return FONT_WEIGHTS.find((w) => w.value === value)?.value ?? fallback;
}

/** Merges untrusted stored JSON over the defaults, discarding anything malformed. */
export function sanitizeSettings(raw: unknown): AppSettings {
  const d = DEFAULT_APP_SETTINGS;
  if (!isRecord(raw)) return d;

  const stored = isRecord(raw.markerColors) ? raw.markerColors : {};
  // Settings saved with the old three-tier palette keep only the 1-transaction color.
  const colors = 'threePlus' in stored ? { one: stored.one } : stored;
  const labels = isRecord(raw.labelVisibility) ? raw.labelVisibility : {};
  const anchor = isRecord(raw.boundsAnchorFrac) ? raw.boundsAnchorFrac : {};
  const view = isRecord(raw.view) ? raw.view : null;
  const template = isRecord(raw.template) ? raw.template : {};

  const lng = view ? finiteNumber(view.lng, NaN, -180, 180) : NaN;
  const lat = view ? finiteNumber(view.lat, NaN, -90, 90) : NaN;
  const zoom = view ? finiteNumber(view.zoom, NaN, 0, 24) : NaN;

  return {
    version: SETTINGS_VERSION,
    mapStyleMode: raw.mapStyleMode === 'satellite' ? 'satellite' : 'standard',
    markerSize: finiteNumber(raw.markerSize, d.markerSize, MARKER_SIZE_MIN, MARKER_SIZE_MAX),
    markerColors: {
      one: color(colors.one, d.markerColors.one),
      two: color(colors.two, d.markerColors.two),
      three: color(colors.three, d.markerColors.three),
      fourPlus: color(colors.fourPlus, d.markerColors.fourPlus),
    },
    labelVisibility: {
      poi: bool(labels.poi, d.labelVisibility.poi),
      building: bool(labels.building, d.labelVisibility.building),
      road: bool(labels.road, d.labelVisibility.road),
    },
    paper: raw.paper === 'tabloid' ? 'tabloid' : 'letter',
    boundsAnchorFrac: {
      x: finiteNumber(anchor.x, d.boundsAnchorFrac.x, 0, 1),
      y: finiteNumber(anchor.y, d.boundsAnchorFrac.y, 0, 1),
    },
    boundsScaleFrac: finiteNumber(raw.boundsScaleFrac, d.boundsScaleFrac, 0.08, 0.92),
    template: {
      enabled: bool(template.enabled, d.template.enabled),
      title: text(template.title, d.template.title),
      titleWeight: weight(template.titleWeight, d.template.titleWeight),
      subtitle: text(template.subtitle, d.template.subtitle),
      subtitleWeight: weight(template.subtitleWeight, d.template.subtitleWeight),
      barColor: color(template.barColor, d.template.barColor),
    },
    view: Number.isNaN(lng) || Number.isNaN(lat) || Number.isNaN(zoom) ? null : { lng, lat, zoom },
    hiddenIds: Array.isArray(raw.hiddenIds)
      ? raw.hiddenIds.filter((id): id is string => typeof id === 'string')
      : [],
  };
}

/** Order-independent comparison used for the "unsaved changes" indicator. */
export function settingsEqual(a: AppSettings, b: AppSettings): boolean {
  const norm = (s: AppSettings) => JSON.stringify({ ...s, hiddenIds: [...s.hiddenIds].sort() });
  return norm(a) === norm(b);
}
