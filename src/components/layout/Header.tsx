import type { CSSProperties } from 'react';
import { config } from '../../config/env';
import type { SaveState } from '../../hooks/useAppSettings';

const tabBase: CSSProperties = {
  padding: '10px 16px',
  fontSize: 13,
  fontWeight: 600,
  borderRadius: 6,
  cursor: 'pointer',
  transition: 'background 0.15s, color 0.15s',
};

const tabActive: CSSProperties = {
  ...tabBase,
  background: 'var(--color-pale-blue-grey)',
  color: 'var(--color-dark-blue)',
};

const tabInactive: CSSProperties = {
  ...tabBase,
  background: 'transparent',
  color: 'var(--color-fg-muted)',
};

export type Screen = 'intake' | 'workspace' | 'clients';

interface HeaderProps {
  screen: Screen;
  onNavigate: (screen: Screen) => void;
  propertyCount: number;
  dirty: boolean;
  saveState: SaveState;
  onSave: () => void;
}

const linkButton: CSSProperties = {
  border: '1.5px solid var(--color-dark-blue)',
  background: 'transparent',
  color: 'var(--color-dark-blue)',
  font: '600 12px var(--font-sans)',
  padding: '6px 12px',
  borderRadius: 4,
  cursor: 'pointer',
  textDecoration: 'none',
  whiteSpace: 'nowrap',
};

export function Header({ screen, onNavigate, propertyCount, dirty, saveState, onSave }: HeaderProps) {
  async function signOut() {
    await fetch('/api/admin/logout', { method: 'POST' });
    window.location.href = '/admin/login';
  }

  const saving = saveState.status === 'saving';
  const statusText =
    saveState.status === 'error'
      ? saveState.message
      : saving
        ? 'Saving…'
        : dirty
          ? 'Unsaved changes'
          : saveState.status === 'saved'
            ? 'Saved — client maps updated'
            : '';
  const statusColor =
    saveState.status === 'error'
      ? 'var(--color-red)'
      : dirty
        ? 'var(--color-orange, #FA6609)'
        : 'var(--color-fg-muted)';

  return (
    <header
      style={{
        height: 64,
        flex: 'none',
        background: 'var(--color-white)',
        borderBottom: '2px solid var(--color-dark-blue)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 28px',
        gap: 28,
        boxShadow: 'var(--shadow-sm)',
        position: 'relative',
        zIndex: 20,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <img src="/colliers-logo.svg" alt="Colliers" style={{ height: 34, display: 'block' }} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-deep-blue)', lineHeight: 1.1 }}>
            {config.appTitle}
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--color-fg-muted)', letterSpacing: '0.02em' }}>
            {config.appSubtitle}
          </div>
        </div>
      </div>
      <nav style={{ display: 'flex', gap: 4, marginLeft: 12 }}>
        <div style={screen === 'intake' ? tabActive : tabInactive} onClick={() => onNavigate('intake')}>
          Data intake
        </div>
        <div style={screen === 'workspace' ? tabActive : tabInactive} onClick={() => onNavigate('workspace')}>
          Print view
        </div>
        <div style={screen === 'clients' ? tabActive : tabInactive} onClick={() => onNavigate('clients')}>
          Clients
        </div>
      </nav>
      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ fontSize: 12, color: 'var(--color-fg-muted)' }}>
          <span style={{ fontWeight: 700, color: 'var(--color-dark-blue)' }}>{propertyCount}</span>{' '}
          transactions loaded
        </div>
        {statusText && (
          <div style={{ fontSize: 11.5, color: statusColor, maxWidth: 190, lineHeight: 1.2 }}>{statusText}</div>
        )}
        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          title="Saves marker, map, label and hidden-property settings (and the current map view) for every client map"
          style={{
            border: 'none',
            background: 'var(--color-dark-blue)',
            color: '#fff',
            font: '600 12.5px var(--font-sans)',
            padding: '8px 16px',
            borderRadius: 4,
            cursor: saving ? 'wait' : 'pointer',
            opacity: saving ? 0.6 : 1,
          }}
        >
          Save settings
        </button>
        <div
          style={{
            padding: '4px 10px',
            borderRadius: 999,
            background: 'var(--color-pale-blue-grey)',
            color: 'var(--color-dark-blue)',
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          Admin
        </div>
        <button type="button" style={linkButton} onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
    </header>
  );
}
