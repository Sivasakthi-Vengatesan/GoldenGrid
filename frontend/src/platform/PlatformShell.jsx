import React, { useEffect, useState } from 'react';
import { api, useGoldenGridState } from '../api/client';
import { NAV_GROUPS, WorkspaceSidebar } from './components/WorkspaceSidebar';
import { ContextToolbar } from './components/ContextToolbar';
import { deriveOperationalAlerts } from './utils/operationalAlerts';
import { CommandCentreWorkspace } from './workspaces/CommandCentreWorkspace';
import { EmergencyIntakeWorkspace, VictimMobileStandalone } from './workspaces/EmergencyIntakeWorkspace';
import { FirstResponseWorkspace } from './workspaces/FirstResponseWorkspace';
import { FleetOperationsWorkspace } from './workspaces/FleetOperationsWorkspace';
import { HospitalNetworkWorkspace } from './workspaces/HospitalNetworkWorkspace';
import { TrafficCoordinationWorkspace } from './workspaces/TrafficCoordinationWorkspace';
import { ResponseIntelligenceWorkspace } from './workspaces/ResponseIntelligenceWorkspace';
import { SimulationLabWorkspace } from './workspaces/SimulationLabWorkspace';
import { SettingsWorkspace } from './workspaces/SettingsWorkspace';
import './styles/ops.css';

function resolveWorkspaceId(path) {
  const clean = path.split('?')[0];
  if (path.includes('role=victim') || clean.startsWith('/intake')) return 'intake';
  if (path.includes('role=analytics') || clean.startsWith('/intelligence')) return 'intelligence';
  if (clean.startsWith('/analytics')) return 'analytics';
  if (clean.startsWith('/victim')) return 'victim_standalone';
  if (clean.startsWith('/responder')) return 'responder';
  if (clean.startsWith('/ambulance')) return 'fleet';
  if (clean.startsWith('/hospital')) return 'hospital';
  if (clean.startsWith('/traffic-control')) return 'traffic';
  if (clean.startsWith('/audit')) return 'audit';
  if (clean.startsWith('/simulation')) return 'simulation';
  if (clean.startsWith('/network')) return 'network';
  if (clean.startsWith('/settings')) return 'settings';
  return 'command';
}

function findMeta(id) {
  if (id === 'intelligence') return { groupLabel: 'Intelligence', item: { id: 'analytics', label: 'Analytics', path: '/analytics' } };
  if (id === 'audit') return { groupLabel: 'System', item: { id: 'audit', label: 'Settings · Audit Explorer', path: '/audit' } };
  if (id === 'network') return { groupLabel: 'System', item: { id: 'network', label: 'Settings · Network Diagnostics', path: '/network' } };
  if (id === 'responder') return { groupLabel: 'Operations', item: { id: 'responder', label: 'First Response', path: '/responder' } };
  for (const g of NAV_GROUPS) {
    const found = g.items.find((i) => i.id === id);
    if (found) return { groupLabel: g.label, item: found };
  }
  return { groupLabel: 'Operations', item: NAV_GROUPS[0].items[0] };
}

export function PlatformShell({ currentPath, onNavigate }) {
  const { state, wsConnected, lastClientSyncAt, error, setError, busy, runAction } = useGoldenGridState(true);
  const [activeId, setActiveId] = useState(() => resolveWorkspaceId(currentPath));
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [simulatedRole, setSimulatedRole] = useState('DISPATCHER');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');

  useEffect(() => {
    setActiveId(resolveWorkspaceId(currentPath));
  }, [currentPath]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (activeId === 'victim_standalone') {
    return (
      <VictimMobileStandalone
        state={state}
        busy={busy}
        onAction={runAction}
        api={api}
        onExit={() => onNavigate('/command-centre')}
      />
    );
  }

  const { item } = findMeta(activeId);
  const alerts = deriveOperationalAlerts(state);
  const allItems = [
    ...NAV_GROUPS.flatMap((g) => g.items.map((it) => ({ ...it, group: g.label }))),
    { id: 'responder', label: 'First Response', path: '/responder', group: 'Operations' },
    { id: 'audit', label: 'Audit Explorer (Settings)', path: '/audit', group: 'System' },
    { id: 'network', label: 'Network Diagnostics (Settings)', path: '/network', group: 'System' },
    ...(state?.incident
      ? [{ id: 'command', label: `${state.incident.code} — ${state.incident.title}`, path: '/command-centre', group: 'INCIDENT' }]
      : []),
    ...(state?.resources || []).map((r) => ({
      id: r.resource_type === 'COMMUNITY_RESPONDER' ? 'responder' : 'fleet',
      label: `${r.callsign} — ${r.status}`,
      path: r.resource_type === 'COMMUNITY_RESPONDER' ? '/responder' : '/ambulance',
      group: 'UNIT',
    })),
    ...(state?.facilities || []).map((f) => ({
      id: 'hospital',
      label: `${f.id.replace('HOSP-', 'H')} — ${f.name.split('—')[0].trim()}`,
      path: '/hospital',
      group: 'HOSPITAL',
    })),
  ];
  const filteredItems = allItems.filter((it) =>
    it.label.toLowerCase().includes(paletteQuery.trim().toLowerCase()) ||
    it.group.toLowerCase().includes(paletteQuery.trim().toLowerCase())
  );

  const selectWorkspace = (navItem) => {
    setActiveId(navItem.id);
    onNavigate(navItem.path, false);
  };

  return (
    <div className={`ops-shell ${collapsed ? 'ops-shell--collapsed' : ''} ${darkMode ? 'ops-shell--dark' : ''}`}>
      <WorkspaceSidebar
        activeId={activeId}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        darkMode={darkMode}
        state={state}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onSelect={selectWorkspace}
        onCloseMobile={() => setMobileOpen(false)}
        onNavigate={onNavigate}
      />

      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 110 }}
          aria-hidden="true"
        />
      )}

      <div className="ops-main-col">
        <ContextToolbar
          workspaceLabel={item.label}
          wsConnected={wsConnected}
          networkMode={state?.network_mode || 'ONLINE'}
          lastClientSyncAt={lastClientSyncAt}
          serverTime={state?.server_time}
          simulatedRole={simulatedRole}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onChangeRole={setSimulatedRole}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
          alerts={alerts}
          timelineEvents={state?.incident?.timeline || []}
          onOpenAudit={() => selectWorkspace(findMeta('audit').item)}
          onNavigateHome={() => selectWorkspace(findMeta('command').item)}
        />

        <main className="ops-workspace">
          {(!wsConnected || state?.network_mode === 'OFFLINE') && state && (
            <div
              role="status"
              style={{
                marginBottom: 14,
                padding: '9px 14px',
                borderRadius: 6,
                background: state.network_mode === 'OFFLINE' ? 'var(--ops-critical-bg)' : 'var(--ops-warning-bg)',
                border: '1px solid var(--ops-divider)',
                color: state.network_mode === 'OFFLINE' ? 'var(--ops-critical)' : 'var(--ops-warning)',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              Warning: Operational data may be stale ({state.network_mode === 'OFFLINE' ? 'Simulated Offline — store-and-forward queue active' : 'WebSocket reconnecting'}).
            </div>
          )}

          {error && (
            <div
              role="alert"
              style={{
                marginBottom: 14,
                padding: '10px 14px',
                borderRadius: 6,
                background: 'var(--ops-critical-bg)',
                border: '1px solid #EEC0B3',
                color: 'var(--ops-critical)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                fontSize: '0.88rem',
              }}
            >
              <span>{error}</span>
              <button
                type="button"
                className="gg-btn gg-btn--secondary gg-btn--sm"
                onClick={() => setError(null)}
              >
                Dismiss
              </button>
            </div>
          )}

          {!state ? (
            <div className="ops-surface" style={{ padding: 32 }}>
              <div className="ops-sub-h">Connecting to GoldenGrid state server...</div>
            </div>
          ) : (
            <>
              {activeId === 'command' && (
                <CommandCentreWorkspace state={state} busy={busy} onAction={runAction} api={api} simulatedRole={simulatedRole} onNavigate={onNavigate} />
              )}
              {activeId === 'intake' && (
                <EmergencyIntakeWorkspace state={state} busy={busy} onAction={runAction} api={api} onOpenStandalone={() => onNavigate('/victim')} />
              )}
              {activeId === 'responder' && (
                <FirstResponseWorkspace state={state} busy={busy} onAction={runAction} api={api} />
              )}
              {activeId === 'fleet' && (
                <FleetOperationsWorkspace state={state} busy={busy} onAction={runAction} api={api} simulatedRole={simulatedRole} />
              )}
              {activeId === 'hospital' && (
                <HospitalNetworkWorkspace state={state} busy={busy} onAction={runAction} api={api} simulatedRole={simulatedRole} />
              )}
              {activeId === 'traffic' && (
                <TrafficCoordinationWorkspace state={state} busy={busy} onAction={runAction} api={api} />
              )}
              {(activeId === 'intelligence' || activeId === 'analytics') && (
                <ResponseIntelligenceWorkspace state={state} />
              )}
              {activeId === 'simulation' && (
                <SimulationLabWorkspace state={state} busy={busy} onAction={runAction} api={api} onNavigate={onNavigate} />
              )}
              {(activeId === 'settings' || activeId === 'audit' || activeId === 'network') && (
                <SettingsWorkspace
                  state={state}
                  simulatedRole={simulatedRole}
                  onChangeRole={setSimulatedRole}
                  onNavigate={onNavigate}
                  busy={busy}
                  onAction={runAction}
                  api={api}
                  initialTab={activeId === 'audit' ? 'audit' : activeId === 'network' ? 'network' : 'environment'}
                />
              )}
            </>
          )}
        </main>
      </div>

      {paletteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Workspace Command Palette"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(24,45,54,0.45)',
            display: 'grid',
            placeItems: 'start center',
            paddingTop: '12vh',
            zIndex: 200,
          }}
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="ops-surface"
            style={{ width: '92vw', maxWidth: 480, padding: 14, boxShadow: 'var(--shadow-md)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="text"
              autoFocus
              aria-label="Search incidents, units, hospitals, or workspaces"
              placeholder="Search incidents, units, hospitals, workspaces..."
              value={paletteQuery}
              onChange={(e) => setPaletteQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 6,
                border: '1px solid var(--ops-divider-strong)',
                marginBottom: 10,
                fontSize: '0.92rem',
              }}
            />
            <div style={{ display: 'grid', gap: 4, maxHeight: 300, overflowY: 'auto' }}>
              {filteredItems.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => {
                    selectWorkspace(it);
                    setPaletteOpen(false);
                    setPaletteQuery('');
                  }}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '9px 10px',
                    borderRadius: 6,
                    border: 'none',
                    background: activeId === it.id ? 'var(--ops-surface-alt)' : 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <strong style={{ fontSize: '0.88rem', color: 'var(--ops-text-primary)' }}>{it.label}</strong>
                  <span className="gg-mono" style={{ fontSize: '0.72rem', color: 'var(--ops-text-muted)' }}>{it.group}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
