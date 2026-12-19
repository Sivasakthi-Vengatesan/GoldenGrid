import React, { useState } from 'react';
import { Bell, Menu, Moon, Search, Sun, X, AlertTriangle, Info } from 'lucide-react';
import { ConnectionIndicator } from './ConnectionIndicator';
import { filterOperationalTimeline } from '../utils/operationalAlerts';

export function ContextToolbar({
  workspaceLabel,
  wsConnected,
  networkMode,
  lastClientSyncAt,
  serverTime,
  simulatedRole,
  darkMode,
  onToggleTheme,
  onChangeRole,
  onOpenMobileMenu,
  onOpenPalette,
  alerts = [],
  timelineEvents = [],
  onOpenAudit,
  onNavigateHome,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const filteredTimeline = filterOperationalTimeline(timelineEvents);
  const hasUnread = alerts.length > 0 || filteredTimeline.length > 0;

  return (
    <header className="ops-toolbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
        <button
          type="button"
          className="ops-mobile-menu-btn"
          aria-label="Open navigation drawer"
          onClick={onOpenMobileMenu}
          style={{
            background: 'var(--ops-surface-alt)',
            border: '1px solid var(--ops-divider)',
            borderRadius: 6,
            padding: 7,
            cursor: 'pointer',
            color: 'var(--ops-text-primary)',
          }}
        >
          <Menu size={17} />
        </button>

        {/* Breadcrumbs (matches components/top-nav.tsx) */}
        <nav aria-label="Breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, overflow: 'hidden', fontSize: '14px', fontWeight: 500 }}>
          <button
            type="button"
            onClick={onNavigateHome}
            style={{ background: 'none', border: 'none', padding: 0, color: 'var(--ops-text-primary)', fontWeight: 500, fontSize: '14px', cursor: 'pointer' }}
          >
            Home
          </button>
          <span style={{ color: 'var(--ops-text-secondary)' }}>/</span>
          <span style={{ color: 'var(--ops-text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {workspaceLabel}
          </span>
        </nav>

        <span
          className="gg-mono"
          style={{
            fontSize: '11px',
            padding: '2px 8px',
            borderRadius: 6,
            background: '#FEF3C7',
            border: '1px solid #FDE68A',
            color: '#92400E',
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}
        >
          SYNTHETIC PROTOTYPE
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, position: 'relative' }}>
        <button
          type="button"
          onClick={onOpenPalette}
          aria-label="Search incidents, units, hospitals, or workspaces"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            minWidth: 190,
            padding: '6px 10px',
            borderRadius: 6,
            border: '1px solid var(--ops-divider)',
            background: 'var(--ops-surface)',
            color: 'var(--ops-text-secondary)',
            fontSize: '13px',
            cursor: 'pointer',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Search size={14} />
            <span>Search...</span>
          </span>
          <kbd
            className="gg-mono"
            style={{
              fontSize: '11px',
              color: 'var(--ops-text-secondary)',
              background: 'var(--ops-surface-alt)',
              borderRadius: 4,
              padding: '1px 5px',
            }}
          >
            Ctrl K
          </kbd>
        </button>

        <ConnectionIndicator
          wsConnected={wsConnected}
          networkMode={networkMode}
          lastSyncMs={lastClientSyncAt}
          serverTime={serverTime}
        />

        {/* Notifications Popover (matches components/notifications.tsx) */}
        <button
          type="button"
          aria-label="Notifications"
          aria-expanded={notifOpen}
          onClick={() => setNotifOpen((v) => !v)}
          style={{
            position: 'relative',
            background: 'transparent',
            border: 'none',
            borderRadius: 6,
            width: 36,
            height: 36,
            cursor: 'pointer',
            color: 'var(--ops-text-primary)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Bell size={18} />
          {hasUnread && (
            <span
              style={{
                position: 'absolute',
                top: 6,
                right: 7,
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#EF4444',
              }}
            />
          )}
        </button>

        {notifOpen && (
          <div
            role="dialog"
            aria-label="Notifications"
            className="ops-surface"
            style={{
              position: 'absolute',
              top: 46,
              right: 0,
              width: 360,
              maxWidth: '92vw',
              boxShadow: '0 12px 32px rgba(15,23,42,0.14)',
              zIndex: 100,
              padding: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong style={{ fontSize: '14px', fontWeight: 600 }}>Notifications</strong>
              <button
                type="button"
                aria-label="Close notifications"
                onClick={() => setNotifOpen(false)}
                style={{ background: 'none', border: 'none', padding: 4, color: 'var(--ops-text-secondary)', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            {alerts.length === 0 && filteredTimeline.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'var(--ops-text-secondary)', padding: '12px 0' }}>
                No active alerts. Corridor is being monitored.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 10, maxHeight: 320, overflowY: 'auto' }}>
                {alerts.map((al) => (
                  <div
                    key={al.id}
                    className="ops-surface"
                    style={{ padding: 12, boxShadow: 'var(--ops-shadow-card)', display: 'flex', gap: 10, alignItems: 'flex-start' }}
                  >
                    <AlertTriangle size={16} style={{ color: al.severity === 'CRITICAL' ? 'var(--ops-critical)' : 'var(--ops-warning)', flexShrink: 0, marginTop: 2 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ops-text-primary)' }}>{al.title}</div>
                      <div style={{ fontSize: '12.5px', color: 'var(--ops-text-secondary)', marginTop: 2 }}>{al.detail}</div>
                    </div>
                  </div>
                ))}
                {filteredTimeline.slice(0, 4).map((ev) => (
                  <div key={ev.id} className="ops-surface" style={{ padding: 12, boxShadow: 'var(--ops-shadow-card)', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <Info size={16} style={{ color: '#3B82F6', flexShrink: 0, marginTop: 2 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ops-text-primary)' }}>{ev.stage}</div>
                      <div style={{ fontSize: '12.5px', color: 'var(--ops-text-secondary)', marginTop: 2 }}>{ev.details}</div>
                      <div className="gg-mono" style={{ fontSize: '11px', color: 'var(--ops-text-muted)', marginTop: 3 }}>
                        {new Date(ev.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {onOpenAudit && (
              <div style={{ borderTop: '1px solid var(--ops-divider)', marginTop: 12, paddingTop: 10, textAlign: 'right' }}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    onOpenAudit();
                  }}
                  style={{ background: 'none', border: 'none', padding: 0, fontSize: '12.5px', fontWeight: 600, color: 'var(--ops-text-primary)', cursor: 'pointer' }}
                >
                  View Audit Explorer →
                </button>
              </div>
            )}
          </div>
        )}

        {/* Theme Toggle (matches components/theme-toggle.tsx) */}
        <button
          type="button"
          aria-label="Toggle theme"
          onClick={onToggleTheme}
          style={{
            background: 'transparent',
            border: '1px solid var(--ops-divider)',
            borderRadius: 6,
            width: 34,
            height: 34,
            cursor: 'pointer',
            color: 'var(--ops-text-primary)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {darkMode ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        {/* Role Selector */}
        <select
          aria-label="Simulated operator role"
          value={simulatedRole}
          onChange={(e) => onChangeRole(e.target.value)}
          style={{
            border: '1px solid var(--ops-divider)',
            borderRadius: 6,
            padding: '6px 10px',
            background: 'var(--ops-surface)',
            color: 'var(--ops-text-primary)',
            fontSize: '13px',
            fontWeight: 500,
          }}
        >
          <option value="DISPATCHER">Role: Dispatcher</option>
          <option value="FIRST_RESPONDER">Role: First Responder</option>
          <option value="AMBULANCE">Role: Ambulance Crew</option>
          <option value="HOSPITAL">Role: Hospital ED</option>
          <option value="TRAFFIC">Role: Traffic Control</option>
          <option value="BYSTANDER">Role: Bystander (Restricted)</option>
        </select>
      </div>
    </header>
  );
}
