import React from 'react';
import {
  Home,
  PhoneIncoming,
  Ambulance,
  Building2,
  TrafficCone,
  BarChart2,
  Settings,
  FlaskConical,
  Smartphone,
  ChevronLeft,
} from 'lucide-react';
import { BrandMark } from '../../components/BrandMark';

export const NAV_GROUPS = [
  {
    label: 'Operations',
    items: [
      { id: 'command', label: 'Command Centre', path: '/command-centre', icon: Home },
      { id: 'intake', label: 'Emergency Intake', path: '/intake', icon: PhoneIncoming },
      { id: 'fleet', label: 'Fleet Operations', path: '/ambulance', icon: Ambulance },
      { id: 'hospital', label: 'Hospital Network', path: '/hospital', icon: Building2 },
      { id: 'traffic', label: 'Traffic Coordination', path: '/traffic-control', icon: TrafficCone },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { id: 'analytics', label: 'Analytics', path: '/analytics', icon: BarChart2 },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'settings', label: 'Settings', path: '/settings', icon: Settings },
    ],
  },
  {
    label: 'Admin / Demo',
    items: [
      { id: 'simulation', label: 'Simulation Lab', path: '/simulation', icon: FlaskConical },
    ],
  },
];

export function WorkspaceSidebar({
  activeId,
  collapsed,
  mobileOpen,
  darkMode,
  onToggleCollapse,
  onSelect,
  onCloseMobile,
  onNavigate,
}) {
  const isSettingsActive = activeId === 'settings' || activeId === 'audit' || activeId === 'network';

  return (
    <aside
      className={`ops-sidebar ${mobileOpen ? 'ops-sidebar--mobile-open' : ''}`}
      aria-label="Operational Workspaces"
    >
      <div>
        {/* Brand Header */}
        <div
          style={{
            height: 64,
            padding: collapsed ? '0 8px' : '0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            borderBottom: '1px solid var(--ops-divider)',
            gap: 8,
          }}
        >
          {!collapsed && <BrandMark size={26} darkText={!darkMode} />}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--ops-text-secondary)',
              width: 32,
              height: 32,
              borderRadius: 6,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: collapsed ? 0 : 'auto',
            }}
          >
            <ChevronLeft
              size={16}
              style={{
                transform: collapsed ? 'rotate(180deg)' : 'none',
                transition: 'transform 160ms ease',
              }}
            />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav style={{ padding: '8px' }}>
          {NAV_GROUPS.map((group, idx) => (
            <div
              key={group.label}
              style={idx > 0 ? { borderTop: '1px solid var(--ops-divider)', marginTop: 8, paddingTop: 4 } : undefined}
            >
              {!collapsed && <div className="ops-sidebar__group-label">{group.label}</div>}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.id === 'settings'
                    ? isSettingsActive
                    : item.id === 'analytics'
                    ? activeId === 'analytics' || activeId === 'intelligence'
                    : activeId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`ops-nav-item ${active ? 'ops-nav-item--active' : ''}`}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      onSelect(item);
                      onCloseMobile();
                    }}
                    style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}
                  >
                    <Icon size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
                    {!collapsed && <span>{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Separate Victim View Access */}
      <div style={{ borderTop: '1px solid var(--ops-divider)', padding: '8px' }}>
        <button
          type="button"
          className="ops-nav-item"
          title="Open standalone mobile-first Victim view"
          onClick={() => {
            onNavigate('/victim');
            onCloseMobile();
          }}
          style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}
        >
          <Smartphone size={16} aria-hidden="true" />
          {!collapsed && <span>Victim View</span>}
        </button>
      </div>
    </aside>
  );
}
