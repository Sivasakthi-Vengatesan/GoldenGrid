import React, { useEffect, useState } from 'react';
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
  ChevronDown,
} from 'lucide-react';
import { BrandMark } from '../../components/BrandMark';
import {
  deriveOperationalAlerts,
  isIncidentActive,
  summarizeHospitalReadiness,
} from '../utils/operationalAlerts';

export const NAV_GROUPS = [
  {
    label: 'Operations',
    collapsible: false,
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
    collapsible: true,
    items: [
      { id: 'analytics', label: 'Analytics', path: '/analytics', icon: BarChart2 },
    ],
  },
  {
    label: 'System',
    collapsible: true,
    items: [
      { id: 'settings', label: 'Settings', path: '/settings', icon: Settings },
    ],
  },
  {
    label: 'Admin / Demo',
    collapsible: true,
    items: [
      { id: 'simulation', label: 'Simulation Lab', path: '/simulation', icon: FlaskConical },
    ],
  },
];

function computeNavStatusMap(state) {
  if (!state) return {};

  const incident = state.incident || null;
  const activeIncident = isIncidentActive(incident);
  const resources = state.resources || [];
  const facilities = state.facilities || [];
  const junctions = state.junctions || [];
  const packets = state.packets || [];
  const alerts = deriveOperationalAlerts(state);

  const availableUnits = resources.filter((r) => r.status === 'AVAILABLE').length;
  const { verifiedFacilities, unverifiedFacilities } = summarizeHospitalReadiness(facilities);
  const greenCount = junctions.filter((j) => j.state === 'GREEN_CORRIDOR').length;
  const preAlertCount = junctions.filter((j) => ['PRE_ALERT', 'ACKNOWLEDGED'].includes(j.state)).length;
  const queuedPackets = packets.filter((p) => p.status === 'QUEUED').length;
  const networkMode = state.network_mode || 'ONLINE';
  const sim = state.simulation || {};

  const map = {};

  if (activeIncident) {
    map.command = { text: incident.code, tone: 'critical' };
  } else if (alerts.length > 0) {
    map.command = { text: `${alerts.length}`, tone: 'warning' };
  }

  if (activeIncident) {
    if (['DETECTED', 'VERIFYING'].includes(incident.status)) {
      map.intake = { text: 'VERIFY', tone: 'critical' };
    } else {
      map.intake = { text: `${incident.sources?.length || 1} SRC`, tone: 'neutral' };
    }
  }

  if (resources.length > 0) {
    map.fleet = {
      text: `${availableUnits}/${resources.length}`,
      tone: availableUnits === resources.length ? 'success' : 'warning',
    };
  }

  if (facilities.length > 0) {
    map.hospital = {
      text: `${verifiedFacilities.length}/${facilities.length}`,
      tone: unverifiedFacilities.length > 0 ? 'warning' : 'success',
    };
  }

  if (greenCount > 0) {
    map.traffic = { text: `${greenCount} GRN`, tone: 'success' };
  } else if (preAlertCount > 0) {
    map.traffic = { text: `${preAlertCount} PRE`, tone: 'warning' };
  }

  if (networkMode !== 'ONLINE') {
    map.settings = { text: networkMode, tone: 'critical' };
  } else if (queuedPackets > 0) {
    map.settings = { text: `${queuedPackets} Q`, tone: 'warning' };
  }

  if (sim.paused) {
    map.simulation = { text: 'PAUSED', tone: 'warning' };
  } else if (sim.speed && sim.speed !== 1) {
    map.simulation = { text: `${sim.speed}x`, tone: 'neutral' };
  } else if (activeIncident) {
    map.simulation = { text: 'LIVE', tone: 'success' };
  }

  return map;
}

function isNavItemActive(itemId, activeId) {
  if (itemId === 'settings') {
    return activeId === 'settings' || activeId === 'audit' || activeId === 'network';
  }
  if (itemId === 'analytics') {
    return activeId === 'analytics' || activeId === 'intelligence';
  }
  return activeId === itemId;
}

export function WorkspaceSidebar({
  activeId,
  collapsed,
  mobileOpen,
  state,
  onToggleCollapse,
  onSelect,
  onCloseMobile,
  onNavigate,
}) {
  const [openGroups, setOpenGroups] = useState({
    Operations: true,
    Intelligence: true,
    System: true,
    'Admin / Demo': true,
  });

  // Ensure the group containing the active workspace is automatically expanded
  useEffect(() => {
    const owner = NAV_GROUPS.find((g) => g.items.some((it) => isNavItemActive(it.id, activeId)));
    if (owner && !openGroups[owner.label]) {
      setOpenGroups((prev) => ({ ...prev, [owner.label]: true }));
    }
  }, [activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const statusMap = computeNavStatusMap(state);
  const activeIncident = isIncidentActive(state?.incident);

  const toggleGroup = (label) => {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  return (
    <aside
      className={`ops-sidebar ${mobileOpen ? 'ops-sidebar--mobile-open' : ''}`}
      aria-label="Operational Workspaces"
    >
      <div>
        {/* Brand Header */}
        <div
          className="ops-sidebar__header"
          style={{ padding: collapsed ? '0 8px' : '0 14px', justifyContent: collapsed ? 'center' : 'space-between' }}
        >
          {!collapsed && (
            <div style={{ display: 'grid', gap: 1 }}>
              <BrandMark size={26} darkText={false} />
              <span
                style={{
                  fontSize: '10.5px',
                  color: 'var(--ops-nav-group)',
                  paddingLeft: 36,
                  marginTop: -4,
                  letterSpacing: '0.02em',
                }}
              >
                Emergency Operations
              </span>
            </div>
          )}
          <button
            type="button"
            className="ops-sidebar__collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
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
        <nav style={{ padding: '10px 8px' }}>
          {NAV_GROUPS.map((group, idx) => {
            const isOpen = collapsed || !group.collapsible || openGroups[group.label] !== false;
            return (
              <div
                key={group.label}
                style={
                  idx > 0
                    ? { borderTop: '1px solid var(--ops-nav-border)', marginTop: 8, paddingTop: 4 }
                    : undefined
                }
              >
                {!collapsed &&
                  (group.collapsible ? (
                    <button
                      type="button"
                      className="ops-sidebar__group-toggle"
                      aria-expanded={isOpen}
                      onClick={() => toggleGroup(group.label)}
                    >
                      <span>{group.label}</span>
                      <ChevronDown
                        size={12}
                        aria-hidden="true"
                        style={{
                          transform: isOpen ? 'rotate(0deg)' : 'rotate(-90deg)',
                          transition: 'transform 150ms ease',
                        }}
                      />
                    </button>
                  ) : (
                    <div className="ops-sidebar__group-label">{group.label}</div>
                  ))}

                {isOpen &&
                  group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isNavItemActive(item.id, activeId);
                    const badge = statusMap[item.id];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`ops-nav-item ${active ? 'ops-nav-item--active' : ''}`}
                        title={
                          collapsed
                            ? `${item.label}${badge ? ` (${badge.text})` : ''}`
                            : undefined
                        }
                        aria-current={active ? 'page' : undefined}
                        onClick={() => {
                          onSelect(item);
                          onCloseMobile();
                        }}
                        style={{ justifyContent: collapsed ? 'center' : 'space-between' }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <Icon size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
                          {!collapsed && (
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.label}
                            </span>
                          )}
                        </span>
                        {!collapsed && badge && (
                          <span className={`ops-nav-badge ops-nav-badge--${badge.tone}`}>
                            {badge.text}
                          </span>
                        )}
                      </button>
                    );
                  })}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Separate Victim View Access */}
      <div style={{ borderTop: '1px solid var(--ops-nav-border)', padding: '10px 8px' }}>
        <button
          type="button"
          className="ops-nav-item"
          title="Open standalone mobile-first Victim view"
          onClick={() => {
            onNavigate('/victim');
            onCloseMobile();
          }}
          style={{ justifyContent: collapsed ? 'center' : 'space-between' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <Smartphone size={16} aria-hidden="true" />
            {!collapsed && <span>Victim View</span>}
          </span>
          {!collapsed && activeIncident && (
            <span className="ops-nav-badge ops-nav-badge--neutral">SOS</span>
          )}
        </button>
      </div>
    </aside>
  );
}
