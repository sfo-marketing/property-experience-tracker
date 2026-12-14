import { useState } from 'react';
import { clearAllProperties } from '../../lib/db/properties';

interface DangerZoneProps {
  propertyCount: number;
  onCleared: () => void | Promise<void>;
}

/** Collapsed-by-default menu holding destructive actions. */
export function DangerZone({ propertyCount, onCleared }: DangerZoneProps) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClear() {
    setBusy(true);
    setError(null);
    try {
      await clearAllProperties();
      await onCleared();
      setConfirming(false);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear data');
    } finally {
      setBusy(false);
    }
  }

  const btn: React.CSSProperties = {
    padding: '8px 16px',
    borderRadius: 4,
    font: '600 12.5px var(--font-sans)',
    cursor: 'pointer',
  };

  return (
    <div style={{ marginTop: 40 }}>
      <button
        onClick={() => {
          setOpen((o) => !o);
          setConfirming(false);
          setError(null);
        }}
        aria-expanded={open}
        style={{
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          font: '600 12.5px var(--font-sans)',
          color: 'var(--color-fg-muted)',
        }}
      >
        {open ? '▾' : '▸'} Danger zone
      </button>

      {open && (
        <div
          style={{
            marginTop: 10,
            border: '1.5px solid var(--color-red)',
            borderRadius: 'var(--radius-md)',
            padding: '16px 18px',
            background: 'rgba(237,27,52,0.04)',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Clear all property data</div>
          <div style={{ fontSize: 13, color: 'var(--color-fg)', marginBottom: 12, maxWidth: 560 }}>
            Permanently deletes all {propertyCount} loaded propert{propertyCount === 1 ? 'y' : 'ies'}, which also
            empties every client map. Client links, PINs and saved map settings are kept. This cannot be undone.
          </div>

          {error && <div style={{ color: 'var(--color-red)', fontSize: 13, marginBottom: 10 }}>{error}</div>}

          {!confirming ? (
            <button
              disabled={propertyCount === 0}
              onClick={() => setConfirming(true)}
              style={{
                ...btn,
                background: 'transparent',
                color: 'var(--color-red)',
                border: '1.5px solid var(--color-red)',
                opacity: propertyCount === 0 ? 0.5 : 1,
                cursor: propertyCount === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              Clear all data…
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <button
                disabled={busy}
                onClick={handleClear}
                style={{ ...btn, background: 'var(--color-red)', color: '#fff', border: 'none' }}
              >
                {busy ? 'Deleting…' : `Yes, delete ${propertyCount}`}
              </button>
              <button
                disabled={busy}
                onClick={() => setConfirming(false)}
                style={{
                  ...btn,
                  background: 'transparent',
                  color: 'var(--color-fg-muted)',
                  border: '1.5px solid var(--color-light-blue-grey)',
                }}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
