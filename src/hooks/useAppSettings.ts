import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchSettings, saveSettings } from '../lib/db/settings';
import {
  DEFAULT_APP_SETTINGS,
  settingsEqual,
  type AppSettings,
  type SavedMapView,
} from '../lib/settings/appSettings';

export type SaveState =
  | { status: 'idle' }
  | { status: 'saving' }
  | { status: 'saved'; at: number }
  | { status: 'error'; message: string };

/**
 * Admin-side settings: loads the last saved settings from Neon, tracks local
 * edits, and persists them on an explicit Save (so a half-finished tweak never
 * reaches the client-facing Presentation View).
 */
export function useAppSettings() {
  const [loaded, setLoaded] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [saved, setSaved] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle' });
  const captureViewRef = useRef<(() => SavedMapView | null) | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchSettings()
      .then((s) => {
        if (cancelled) return;
        if (s) {
          setSettings(s);
          setSaved(s);
        }
      })
      .catch((err) => console.error('Failed to load settings, using defaults:', err))
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const update = useCallback((patch: Partial<AppSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
    setSaveState((s) => (s.status === 'idle' ? s : { status: 'idle' }));
  }, []);

  const hiddenIds = useMemo(() => new Set(settings.hiddenIds), [settings.hiddenIds]);

  const toggleHidden = useCallback((id: string) => {
    setSettings((s) => {
      const next = new Set(s.hiddenIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { ...s, hiddenIds: [...next] };
    });
  }, []);

  const hideMany = useCallback((ids: Iterable<string>) => {
    setSettings((s) => {
      const next = new Set(s.hiddenIds);
      const before = next.size;
      for (const id of ids) next.add(id);
      return next.size === before ? s : { ...s, hiddenIds: [...next] };
    });
  }, []);

  /** The map registers how to read its current framing so Save can capture it. */
  const registerViewCapture = useCallback((fn: (() => SavedMapView | null) | null) => {
    captureViewRef.current = fn;
  }, []);

  const dirty = !settingsEqual(settings, saved);

  const save = useCallback(async () => {
    const view = captureViewRef.current?.() ?? settings.view;
    const next: AppSettings = { ...settings, view };
    setSaveState({ status: 'saving' });
    try {
      await saveSettings(next);
      setSettings(next);
      setSaved(next);
      setSaveState({ status: 'saved', at: Date.now() });
    } catch (err) {
      setSaveState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Failed to save settings',
      });
    }
  }, [settings]);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  return {
    loaded,
    settings,
    update,
    hiddenIds,
    toggleHidden,
    hideMany,
    registerViewCapture,
    dirty,
    save,
    saveState,
  };
}
