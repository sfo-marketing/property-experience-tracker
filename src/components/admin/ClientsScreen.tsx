import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  clientUrl,
  createClient,
  deleteClient,
  fetchClients,
  updateClient,
  type ClientSummary,
} from '../../lib/db/clients';
import { geocodeAddress, type GeocodeResult } from '../../lib/map/geocode';

const input: CSSProperties = { padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 4, font: '13px var(--font-sans)', boxSizing: 'border-box' };
const btn: CSSProperties = { border: '1.5px solid var(--color-dark-blue)', background: 'transparent', color: 'var(--color-dark-blue)', font: '600 12px var(--font-sans)', padding: '6px 12px', borderRadius: 4, cursor: 'pointer', whiteSpace: 'nowrap' };
const primary: CSSProperties = { ...btn, background: 'var(--color-dark-blue)', color: '#fff' };

function NewClientForm({ onCreated }: { onCreated: (c: ClientSummary) => void }) {
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [picked, setPicked] = useState<GeocodeResult | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  function onQuery(value: string) {
    setQuery(value);
    setPicked(null);
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    window.setTimeout(() => {
      if (ctrl.signal.aborted) return;
      geocodeAddress(value, ctrl.signal)
        .then(setResults)
        .catch(() => undefined);
    }, 300);
  }

  async function submit() {
    if (!name.trim() || !picked) return;
    setBusy(true);
    setError('');
    try {
      const created = await createClient({ name: name.trim(), address: picked.address, lat: picked.lat, lng: picked.lng, pin: pin || undefined });
      onCreated(created);
      setName('');
      setQuery('');
      setResults([]);
      setPicked(null);
      setPin('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the client map.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ background: 'var(--color-white)', border: '1px solid var(--color-border)', borderRadius: 8, padding: 18, display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 560 }}>
      <div style={{ fontWeight: 700, color: 'var(--color-deep-blue)' }}>New client map</div>
      <input style={input} placeholder="Client name" value={name} onChange={(e) => setName(e.target.value)} />
      <div style={{ position: 'relative' }}>
        <input style={{ ...input, width: '100%' }} placeholder="Client property address — start typing" value={query} onChange={(e) => onQuery(e.target.value)} />
        {!picked && results.length > 0 && (
          <div style={{ position: 'absolute', left: 0, right: 0, top: '100%', zIndex: 5, background: '#fff', border: '1px solid var(--color-border)', borderRadius: 4, boxShadow: 'var(--shadow-md)' }}>
            {results.map((r) => (
              <button key={`${r.lat},${r.lng}`} type="button" onClick={() => { setPicked(r); setQuery(r.address); setResults([]); }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 10px', border: 'none', background: '#fff', cursor: 'pointer', font: '13px var(--font-sans)' }}>
                {r.address}
              </button>
            ))}
          </div>
        )}
      </div>
      {picked && <div style={{ fontSize: 12, color: 'var(--color-fg-muted)' }}>Located at {picked.lat.toFixed(5)}, {picked.lng.toFixed(5)}</div>}
      <input style={{ ...input, width: 220 }} placeholder="Optional PIN (4–12 digits)" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
      {error && <div style={{ color: 'var(--color-red)', fontSize: 13 }}>{error}</div>}
      <div>
        <button type="button" style={{ ...primary, opacity: !name.trim() || !picked || busy ? 0.5 : 1 }} disabled={!name.trim() || !picked || busy} onClick={() => void submit()}>
          {busy ? 'Creating…' : 'Create client map'}
        </button>
      </div>
    </div>
  );
}

function ClientRow({ client, onChange, onRemove }: { client: ClientSummary; onChange: (c: ClientSummary) => void; onRemove: (id: string) => void }) {
  const [copied, setCopied] = useState(false);
  const url = clientUrl(client.slug);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy the client link:', url);
    }
  }

  async function run(action: () => Promise<ClientSummary | void>) {
    try {
      const result = await action();
      if (result) onChange(result);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Something went wrong.');
    }
  }

  function setPin() {
    const pin = window.prompt(`New PIN for ${client.name} (4–12 digits). Leave empty to remove the PIN.`, '');
    if (pin === null) return;
    void run(() => updateClient(client.id, { pin: pin.trim() === '' ? null : pin.trim() }));
  }

  function remove() {
    if (!window.confirm(`Delete the map for ${client.name}? Its link will stop working.`)) return;
    void run(async () => {
      await deleteClient(client.id);
      onRemove(client.id);
    });
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--color-border)', flexWrap: 'wrap' }}>
      <div style={{ flex: 1, minWidth: 220 }}>
        <div style={{ fontWeight: 700, color: 'var(--color-deep-blue)' }}>
          {client.name} {!client.published && <span style={{ fontSize: 11, color: 'var(--color-fg-muted)', fontWeight: 600 }}>· UNPUBLISHED</span>}
        </div>
        <div style={{ fontSize: 12, color: 'var(--color-fg-muted)' }}>{client.address}</div>
        <div style={{ fontSize: 11.5, color: 'var(--color-fg-muted)' }}>
          {client.has_pin ? 'PIN protected' : 'No PIN'} · {client.last_viewed_at ? `Last viewed ${new Date(client.last_viewed_at).toLocaleString()}` : 'Not viewed yet'}
        </div>
      </div>
      <a href={url} target="_blank" rel="noreferrer" style={{ ...btn, textDecoration: 'none' }}>Open</a>
      <button type="button" style={btn} onClick={() => void copy()}>{copied ? 'Link copied' : 'Copy link'}</button>
      <button type="button" style={btn} onClick={setPin}>{client.has_pin ? 'Change PIN' : 'Set PIN'}</button>
      <button type="button" style={btn} onClick={() => void run(() => updateClient(client.id, { published: !client.published }))}>
        {client.published ? 'Unpublish' : 'Publish'}
      </button>
      <button type="button" style={{ ...btn, color: 'var(--color-red)', borderColor: 'var(--color-red)' }} onClick={remove}>Delete</button>
    </div>
  );
}

/** Admin: create and manage the per-prospect map links. */
export function ClientsScreen() {
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    fetchClients()
      .then(setClients)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load clients.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 28, display: 'flex', flexDirection: 'column', gap: 24 }}>
      <NewClientForm onCreated={(c) => setClients((prev) => [c, ...prev])} />
      <div style={{ maxWidth: 900 }}>
        <div style={{ fontWeight: 700, color: 'var(--color-deep-blue)', marginBottom: 6 }}>Client maps</div>
        {loading && <div style={{ color: 'var(--color-fg-muted)', fontSize: 13 }}>Loading…</div>}
        {error && <div style={{ color: 'var(--color-red)', fontSize: 13 }}>{error}</div>}
        {!loading && !error && clients.length === 0 && (
          <div style={{ color: 'var(--color-fg-muted)', fontSize: 13 }}>No client maps yet. Create one above and send them the link.</div>
        )}
        {clients.map((c) => (
          <ClientRow
            key={c.id}
            client={c}
            onChange={(next) => setClients((prev) => prev.map((x) => (x.id === next.id ? next : x)))}
            onRemove={(id) => setClients((prev) => prev.filter((x) => x.id !== id))}
          />
        ))}
      </div>
    </div>
  );
}
