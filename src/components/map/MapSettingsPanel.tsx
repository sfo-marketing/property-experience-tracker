import { useEffect, useState } from 'react';
import type { MapStyleMode } from '../../lib/map/mapStyles';
import type { LabelCategory } from '../../lib/map/labelLayers';
import type { LabelVisibility } from '../../lib/map/applyLabelVisibility';
import { DEFAULT_MARKER_COLORS, isHexColor, normalizeHex, type MarkerColors } from '../../lib/map/markerColors';
import { MARKER_SIZE_MAX, MARKER_SIZE_MIN } from '../../lib/settings/appSettings';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

function ToggleSwitch({ checked, onChange, label }: ToggleSwitchProps) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, cursor: 'pointer' }}>
      <span style={{ fontSize: 12.5, color: 'var(--color-fg)' }}>{label}</span>
      <span
        onClick={() => onChange(!checked)}
        style={{
          width: 36,
          height: 20,
          borderRadius: 999,
          background: checked ? 'var(--color-medium-blue)' : 'var(--color-light-blue-grey)',
          position: 'relative',
          flex: 'none',
          transition: 'background 0.15s',
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 2,
            left: checked ? 18 : 2,
            width: 16,
            height: 16,
            borderRadius: '50%',
            background: '#fff',
            boxShadow: '0 1px 2px rgba(0,7,89,0.3)',
            transition: 'left 0.15s',
          }}
        />
      </span>
    </label>
  );
}

interface MapSettingsPanelProps {
  mapStyleMode: MapStyleMode;
  onMapStyleModeChange: (mode: MapStyleMode) => void;
  markerSize: number;
  onMarkerSizeChange: (size: number) => void;
  markerColors: MarkerColors;
  onMarkerColorsChange: (colors: MarkerColors) => void;
  labelVisibility: LabelVisibility;
  onLabelCategoryChange: (category: LabelCategory, visible: boolean) => void;
}

const MIN_MARKER_SIZE = MARKER_SIZE_MIN;
const MAX_MARKER_SIZE = MARKER_SIZE_MAX;

const COLOR_ROWS: { key: keyof MarkerColors; label: string }[] = [
  { key: 'one', label: '1 transaction' },
  { key: 'two', label: '2 transactions' },
  { key: 'three', label: '3 transactions' },
  { key: 'fourPlus', label: '4+ transactions' },
];

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const [text, setText] = useState(value);
  // Follow external changes (e.g. Reset) without fighting in-progress typing.
  useEffect(() => {
    setText((t) => (isHexColor(t) && normalizeHex(t) === normalizeHex(value) ? t : value));
  }, [value]);

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <input
        type="color"
        value={isHexColor(value) ? normalizeHex(value) : '#000000'}
        onChange={(e) => {
          setText(e.target.value);
          onChange(e.target.value);
        }}
        title={label}
        style={{ width: 28, height: 26, border: 'none', borderRadius: 4, padding: 0, cursor: 'pointer', flex: 'none' }}
      />
      <span style={{ flex: 1, fontSize: 12, color: 'var(--color-fg)' }}>{label}</span>
      <input
        type="text"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (isHexColor(e.target.value)) onChange(normalizeHex(e.target.value));
        }}
        style={{ width: 72, border: '1px solid var(--color-border)', borderRadius: 4, padding: '4px 6px', fontSize: 11.5, fontFamily: 'monospace' }}
      />
    </div>
  );
}

export function MapSettingsPanel({
  mapStyleMode,
  onMapStyleModeChange,
  markerSize,
  onMarkerSizeChange,
  markerColors,
  onMarkerColorsChange,
  labelVisibility,
  onLabelCategoryChange,
}: MapSettingsPanelProps) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen((o) => !o)}
        title="Map settings"
        style={{
          width: 40,
          height: 40,
          border: 'none',
          borderRadius: 3,
          background: 'var(--color-white)',
          color: 'var(--color-dark-blue)',
          fontSize: 30,
          lineHeight:0,
          cursor: 'pointer',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        &#9881;
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 38,
            right: 0,
            width: 220,
            background: 'var(--color-white)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-md)',
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <ToggleSwitch
            checked={mapStyleMode === 'satellite'}
            onChange={(checked) => onMapStyleModeChange(checked ? 'satellite' : 'standard')}
            label="Satellite basemap"
          />

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 12.5, color: 'var(--color-fg)' }}>Marker size</span>
              <span style={{ fontSize: 12.5, color: 'var(--color-fg-muted)' }}>{markerSize}px</span>
            </div>
            <input
              type="range"
              min={MIN_MARKER_SIZE}
              max={MAX_MARKER_SIZE}
              value={markerSize}
              onChange={(e) => onMarkerSizeChange(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
              <span style={{ fontSize: 12.5, color: 'var(--color-fg)' }}>Marker colors</span>
              <button
                type="button"
                onClick={() => onMarkerColorsChange(DEFAULT_MARKER_COLORS)}
                style={{ border: 'none', background: 'transparent', color: 'var(--color-medium-blue)', font: '600 11px var(--font-sans)', cursor: 'pointer', padding: 0 }}
              >
                Reset
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {COLOR_ROWS.map(({ key, label }) => (
                <ColorRow
                  key={key}
                  label={label}
                  value={markerColors[key]}
                  onChange={(hex) => onMarkerColorsChange({ ...markerColors, [key]: hex })}
                />
              ))}
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="type-label" style={{ color: 'var(--color-fg-muted)', fontSize: 10.5 }}>
              Map labels
            </div>
            <ToggleSwitch
              checked={labelVisibility.poi}
              onChange={(checked) => onLabelCategoryChange('poi', checked)}
              label="POI names"
            />
            <ToggleSwitch
              checked={labelVisibility.building}
              onChange={(checked) => onLabelCategoryChange('building', checked)}
              label="Building names"
            />
            <ToggleSwitch
              checked={labelVisibility.road}
              onChange={(checked) => onLabelCategoryChange('road', checked)}
              label="Street names"
            />
          </div>
        </div>
      )}
    </div>
  );
}
