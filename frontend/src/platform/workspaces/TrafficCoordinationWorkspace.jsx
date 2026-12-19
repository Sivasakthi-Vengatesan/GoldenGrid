import React, { useState } from 'react';
import { Navigation, CheckCircle2, Clock } from 'lucide-react';

function junctionMeta(state) {
  switch (state) {
    case 'GREEN_CORRIDOR':
      return { label: 'Priority Active', color: 'var(--ops-confirmed)' };
    case 'ACKNOWLEDGED':
      return { label: 'Acknowledged', color: 'var(--color-deep-ocean)' };
    case 'PRE_ALERT':
      return { label: 'Requested', color: 'var(--ops-pending)' };
    case 'RELEASED':
      return { label: 'Released', color: 'var(--ops-text-secondary)' };
    default:
      return { label: 'Normal', color: 'var(--ops-text-muted)' };
  }
}

export function TrafficCoordinationWorkspace({ state, busy, onAction, api }) {
  const junctions = state?.junctions || [];
  const [selectedId, setSelectedId] = useState(junctions[0]?.id || 'JUNC-1');
  const selected = junctions.find((j) => j.id === selectedId) || junctions[0];
  const incident = state?.incident;
  const activeAmb = (state?.resources || []).find((r) => r.id === incident?.assigned_ambulance_id);

  return (
    <div>
      <div className="ops-ws-header">
        <div>
          <h1 className="ops-ws-title">Traffic Coordination</h1>
          <p className="ops-ws-sub">
            Scoped route orchestration along NH-48. All traffic signal states remain synthetic simulations.
          </p>
        </div>
      </div>

      {/* Sequential Corridor Progression Strip */}
      <div className="ops-surface" style={{ padding: 20, marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <h2 className="ops-sub-h" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Navigation size={16} color="#1F685F" /> Corridor Sequence (Incident → Hospital B)
          </h2>
          <span className="gg-mono" style={{ fontSize: '0.78rem', color: 'var(--ops-text-secondary)' }}>
            {activeAmb ? `${activeAmb.callsign} at KM ${activeAmb.location.km_marker} (${activeAmb.status})` : 'No active ambulance transit'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          {junctions.map((j) => {
            const meta = junctionMeta(j.state);
            const isSel = j.id === selected?.id;
            return (
              <button
                key={j.id}
                type="button"
                onClick={() => setSelectedId(j.id)}
                style={{
                  textAlign: 'left',
                  padding: 12,
                  borderRadius: 8,
                  border: isSel ? '2px solid var(--color-deep-ocean)' : '1px solid var(--ops-divider)',
                  background: j.state === 'GREEN_CORRIDOR' ? 'var(--ops-confirmed-bg)' : '#FFFFFF',
                  cursor: 'pointer',
                }}
              >
                <div className="gg-mono" style={{ fontSize: '0.72rem', color: 'var(--ops-text-muted)' }}>KM {j.km_marker}</div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', margin: '2px 0 6px' }}>{j.name.split(':')[1] || j.name}</div>
                <span className="ops-status-text" style={{ color: meta.color }}>
                  <span className="ops-dot" style={{ background: meta.color }} />
                  {meta.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Junction Control Inspector */}
      {selected && (
        <div className="ops-surface" style={{ padding: 20, display: 'grid', gap: 14 }}>
          <div style={{ borderBottom: '1px solid var(--ops-divider)', paddingBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <div className="gg-mono" style={{ fontSize: '0.72rem', color: 'var(--ops-text-muted)' }}>JUNCTION INSPECTOR · {selected.id}</div>
              <h2 className="ops-section-h">{selected.name}</h2>
            </div>
            <span className="ops-status-text" style={{ color: junctionMeta(selected.state).color }}>
              <span className="ops-dot" style={{ background: junctionMeta(selected.state).color }} />
              {junctionMeta(selected.state).label}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, fontSize: '0.86rem' }}>
            <div><span style={{ color: 'var(--ops-text-secondary)' }}>Location:</span> <strong className="gg-mono">KM {selected.km_marker}</strong></div>
            <div><span style={{ color: 'var(--ops-text-secondary)' }}>Related Incident:</span> <strong className="gg-mono">{incident ? incident.code : 'None'}</strong></div>
            <div><span style={{ color: 'var(--ops-text-secondary)' }}>Request Time:</span> <strong className="gg-mono">{selected.requested_at ? new Date(selected.requested_at).toLocaleTimeString() : '—'}</strong></div>
            <div><span style={{ color: 'var(--ops-text-secondary)' }}>Acknowledged:</span> <strong className="gg-mono">{selected.acknowledged_at ? new Date(selected.acknowledged_at).toLocaleTimeString() : 'Pending'}</strong></div>
            <div><span style={{ color: 'var(--ops-text-secondary)' }}>Priority Expiry:</span> <strong className="gg-mono">{selected.expires_at ? new Date(selected.expires_at).toLocaleTimeString() : '—'}</strong></div>
          </div>

          <div style={{ fontSize: '0.84rem', color: 'var(--ops-text-secondary)' }}>
            <Clock size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            {selected.priority_reason || 'Normal municipal signal timing'}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', borderTop: '1px solid var(--ops-divider)', paddingTop: 12 }}>
            <button
              type="button"
              className="gg-btn gg-btn--secondary gg-btn--sm"
              disabled={busy}
              onClick={() => onAction(() => api.overrideJunction({ junction_id: selected.id, state: 'ACKNOWLEDGED', reason: 'Traffic unit acknowledged request' }))}
            >
              Acknowledge Request
            </button>
            <button
              type="button"
              className="gg-btn gg-btn--primary gg-btn--sm"
              disabled={busy || !incident || ['CLOSED', 'FALSE_ALERT', 'CANCELLED'].includes(incident.status)}
              onClick={() => onAction(() => api.overrideJunction({ junction_id: selected.id, state: 'GREEN_CORRIDOR', reason: 'Corridor priority active (synthetic)' }))}
            >
              <CheckCircle2 size={14} /> Activate Priority
            </button>
            <button
              type="button"
              className="gg-btn gg-btn--secondary gg-btn--sm"
              disabled={busy}
              onClick={() => onAction(() => api.overrideJunction({ junction_id: selected.id, state: 'RELEASED', reason: 'Ambulance cleared junction' }))}
            >
              Release Junction
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
