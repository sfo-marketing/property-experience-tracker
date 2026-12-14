import { useState } from 'react';
import { DEFAULT_BAR_COLOR, FONT_WEIGHTS, type FontWeight, type PrintTemplate } from '../../lib/export/template';
import { isHexColor, normalizeHex } from '../../lib/map/markerColors';

interface TemplatePanelProps {
  template: PrintTemplate;
  onChange: (template: PrintTemplate) => void;
}

const BAR_SWATCHES = [
  { color: DEFAULT_BAR_COLOR, name: 'Colliers Deep Blue (default)' },
  { color: '#25408f', name: 'Colliers Blue' },
  { color: '#618ac7', name: 'Colliers Light Blue' },
  { color: '#2ab6a9', name: 'Colliers Green' },
  { color: '#e97924', name: 'Colliers Orange' },
  { color: '#ee3124', name: 'Colliers Red' },
];

const labelStyle: React.CSSProperties = { font: '700 11px var(--font-sans)', color: 'var(--color-fg-muted)', textTransform: 'uppercase' };
const fieldStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '6px 8px',
  borderRadius: 4,
  border: '1px solid var(--color-light-blue-grey)',
  font: '400 13px var(--font-sans)',
};

function WeightSelect({ label, value, onChange }: { label: string; value: FontWeight; onChange: (w: FontWeight) => void }) {
  return (
    <select aria-label={label} style={fieldStyle} value={value} onChange={(e) => onChange(Number(e.target.value) as FontWeight)}>
      {FONT_WEIGHTS.map((w) => (
        <option key={w.value} value={w.value}>
          {w.label}
        </option>
      ))}
    </select>
  );
}

function BarColorPicker({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const [open, setOpen] = useState(false);
  const [hex, setHex] = useState('');

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setHex(value);
          setOpen((o) => !o);
        }}
        style={{ ...fieldStyle, display: 'flex', alignItems: 'center', gap: 8, background: '#fff', cursor: 'pointer' }}
      >
        <span style={{ width: 16, height: 16, borderRadius: 3, background: value }} />
        <span style={{ flex: 1, textAlign: 'left' }}>{value === DEFAULT_BAR_COLOR ? 'Colliers default' : value}</span>
        <span>▸</span>
      </button>

      {open && (
        // Flies out to the left, since the panel sits against the map's right edge.
        <div
          style={{
            position: 'absolute',
            right: 'calc(100% + 20px)',
            top: 0,
            width: 190,
            background: '#fff',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-md)',
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {BAR_SWATCHES.map((s) => (
              <button
                key={s.color}
                type="button"
                title={s.name}
                aria-label={s.name}
                onClick={() => {
                  setHex(s.color);
                  onChange(s.color);
                }}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 4,
                  background: s.color,
                  border: value === s.color ? '2px solid #111' : '2px solid #fff',
                  boxShadow: '0 0 0 1px var(--color-border)',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
          <div style={labelStyle}>Custom color</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <input type="color" aria-label="Pick custom color" value={value} onChange={(e) => {
              setHex(e.target.value);
              onChange(e.target.value);
            }} />
            <input
              aria-label="Custom hex color"
              style={fieldStyle}
              value={hex}
              onChange={(e) => {
                setHex(e.target.value);
                if (isHexColor(e.target.value)) onChange(normalizeHex(e.target.value));
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function TemplatePanel({ template, onChange }: TemplatePanelProps) {
  const [open, setOpen] = useState(false);
  const patch = (p: Partial<PrintTemplate>) => onChange({ ...template, ...p });

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{
          border: 'none',
          padding: '10px 16px',
          borderRadius: 4,
          font: '600 13.5px var(--font-sans)',
          cursor: 'pointer',
          background: '#fff',
          color: 'var(--color-dark-blue)',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        Page template
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: 'calc(100% + 8px)',
            width: 270,
            background: '#fff',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-md)',
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            zIndex: 5,
          }}
        >
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
            <input type="checkbox" checked={template.enabled} onChange={(e) => patch({ enabled: e.target.checked })} />
            Include on PDF
          </label>
          <div style={labelStyle}>Title</div>
          <textarea
            aria-label="Title"
            rows={2}
            maxLength={120}
            style={{ ...fieldStyle, resize: 'vertical' }}
            value={template.title}
            onChange={(e) => patch({ title: e.target.value })}
          />
          <WeightSelect label="Title weight" value={template.titleWeight} onChange={(titleWeight) => patch({ titleWeight })} />
          <div style={{ ...labelStyle, marginTop: 6 }}>Subtitle</div>
          <input
            aria-label="Subtitle"
            maxLength={120}
            style={fieldStyle}
            value={template.subtitle}
            onChange={(e) => patch({ subtitle: e.target.value })}
          />
          <WeightSelect label="Subtitle weight" value={template.subtitleWeight} onChange={(subtitleWeight) => patch({ subtitleWeight })} />
          <div style={{ ...labelStyle, marginTop: 6 }}>Subtitle bar color</div>
          <BarColorPicker value={template.barColor} onChange={(barColor) => patch({ barColor })} />
        </div>
      )}
    </div>
  );
}
