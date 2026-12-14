'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Header, type Screen } from '../layout/Header';
import { MapWorkspaceScreen } from '../map/MapWorkspaceScreen';
import { DataIntakeScreen } from '../intake/DataIntakeScreen';
import { ClientsScreen } from './ClientsScreen';
import { useAppSettings } from '../../hooks/useAppSettings';
import { findSupersededDuplicateIds } from '../../lib/properties/duplicateAddresses';
import { fetchAllProperties, bulkUpdateOrder } from '../../lib/db/properties';
import type { PropertyRow } from '../../lib/db/types';
import type { OrderChange } from '../../lib/numbering/numbering';

export default function AdminApp() {
  const [screen, setScreen] = useState<Screen>('intake');
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const {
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
  } = useAppSettings();

  const supersededDuplicateIds = useMemo(
    () => findSupersededDuplicateIds(properties),
    [properties],
  );

  const refreshProperties = useCallback(async (): Promise<PropertyRow[]> => {
    try {
      const rows = await fetchAllProperties();
      setProperties(rows);
      return rows;
    } catch (err) {
      console.error('Failed to load properties:', err);
      return [];
    }
  }, []);

  useEffect(() => {
    void refreshProperties();
  }, [refreshProperties]);

  /** After file import: hide older transactions at duplicated addresses (keep most recent). */
  const handleImported = useCallback(async () => {
    const rows = await refreshProperties();
    hideMany(findSupersededDuplicateIds(rows));
  }, [refreshProperties, hideMany]);

  async function handleApplyOrderUpdates(updates: OrderChange[]) {
    const previous = properties;
    const byId = new Map(updates.map((u) => [u.id, u]));
    setProperties((prev) =>
      prev.map((p) => {
        const u = byId.get(p.id);
        return u ? { ...p, list_order: u.list_order, current_number: u.current_number } : p;
      }),
    );
    try {
      await bulkUpdateOrder(updates);
    } catch (err) {
      console.error('Failed to persist order update, rolling back:', err);
      setProperties(previous);
    }
  }

  return (
    <div style={{ height: '100vh', overflow: 'hidden', fontFamily: 'var(--font-sans)', display: 'flex', flexDirection: 'column' }}>
      <Header
        screen={screen}
        onNavigate={setScreen}
        propertyCount={properties.length}
        dirty={dirty}
        saveState={saveState}
        onSave={() => void save()}
      />
      {screen === 'intake' && (
        <DataIntakeScreen
          existingProperties={properties}
          hiddenIds={hiddenIds}
          supersededDuplicateIds={supersededDuplicateIds}
          onToggleHidden={toggleHidden}
          onPropertiesChanged={() => {
            void refreshProperties();
          }}
          onImported={handleImported}
          onGoToWorkspace={() => setScreen('workspace')}
        />
      )}
      {screen === 'clients' && <ClientsScreen />}
      {/* Wait for saved settings so the map opens with the saved view/style. */}
      {screen === 'workspace' && loaded && (
        <MapWorkspaceScreen
          properties={properties}
          hiddenIds={hiddenIds}
          supersededDuplicateIds={supersededDuplicateIds}
          onToggleHidden={toggleHidden}
          onApplyOrderUpdates={handleApplyOrderUpdates}
          settings={settings}
          onSettingsChange={update}
          registerViewCapture={registerViewCapture}
        />
      )}
    </div>
  );
}

