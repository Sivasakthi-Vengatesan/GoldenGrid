import React, { useState } from 'react';
import { Shield, CheckCircle2, AlertTriangle, Navigation } from 'lucide-react';

export function FirstResponseWorkspace({ state, busy, onAction, api }) {
  const [obsVictims, setObsVictims] = useState('');
  const [hazards, setHazards] = useState([]);
  const [sceneNotes, setSceneNotes] = useState('');

  const incident = state?.incident;
  const responder = (state?.resources || []).find((r) => r.id === 'RESP-07');
  const isAssigned = Boolean(incident && incident.assigned_responder_id === 'RESP-07');
  const ra = incident?.responder_assessment;

  const toggleHazard = (h) => {
    setHazards((prev) => (prev.includes(h) ? prev.filter((x) => x !== h) : [...prev, h]));
  };

  const canAck = isAssigned && !ra?.acknowledged;
  const canEnRoute = isAssigned && responder?.status !== 'EN_ROUTE' && responder?.status !== 'ON_SCENE';
  const canArrive = isAssigned && responder?.status !== 'ON_SCENE' && !ra?.completed;
  const canUpdate = isAssigned && (responder?.status === 'EN_ROUTE' || responder?.status === 'ON_SCENE') && !ra?.completed;
  const canComplete = isAssigned && responder?.status === 'ON_SCENE' && !ra?.completed;

  return (
    <div>
      <div className="ops-ws-header">
        <div>
          <h1 className="ops-ws-title">First Response</h1>
          <p className="ops-ws-sub">
            Unit RESP-07 · {responder?.name} · Status: {responder?.status || 'AVAILABLE'}
          </p>
        </div>
        <div className="gg-mono" style={{ fontSize: '0.8rem', color: 'var(--ops-text-secondary)' }}>
          Last telemetry: {responder ? new Date(responder.last_updated).toLocaleTimeString() : '—'}
        </div>
      </div>

      {!isAssigned ? (
        <div className="ops-surface" style={{ padding: 24, display: 'grid', gap: 12 }}>
          <h2 className="ops-section-h">Available for assignment</h2>
          <p style={{ margin: 0, color: 'var(--ops-text-secondary)', fontSize: '0.9rem' }}>
            {incident
              ? `Incident ${incident.code} is active (${incident.status}), awaiting dispatcher assignment to RESP-07.`
              : 'No active corridor incidents. Standby position at KM 39.7 Village Patrol.'}
          </p>
          <div style={{ borderTop: '1px solid var(--ops-divider)', paddingTop: 12, fontSize: '0.86rem' }}>
            <strong>Unit Capabilities:</strong> {responder?.capabilities.join(' · ')}
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18, alignItems: 'start' }}>
          {/* Assignment & Navigation Panel */}
          <div className="ops-surface" style={{ padding: 20, display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--ops-divider)', paddingBottom: 10 }}>
              <h2 className="ops-section-h" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Shield size={17} color="#1F685F" /> Assignment · {incident.code}
              </h2>
              <span className="gg-mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ops-confirmed)' }}>
                {ra?.completed ? 'COMPLETED' : ra?.acknowledged ? 'ACKNOWLEDGED' : 'AWAITING ACK'}
              </span>
            </div>

            <div style={{ display: 'grid', gap: 8, fontSize: '0.88rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ops-text-secondary)' }}>Location</span>
                <strong>{incident.location.label}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ops-text-secondary)' }}>Simulated Travel Estimate</span>
                <strong className="gg-mono">{responder?.eta_to_scene_min ?? 3.5} min</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ops-text-secondary)' }}>Unverified / Bystander Cues</span>
                <span>{incident.triage.victim_count} probable · Fire: {incident.triage.fire_hazard ? 'Flagged' : 'None reported'}</span>
              </div>
            </div>

            {incident.triage.fire_hazard && (
              <div style={{ padding: 10, borderRadius: 6, background: 'var(--ops-critical-bg)', border: '1px solid #EEC0B3', color: 'var(--ops-critical)', fontSize: '0.86rem', fontWeight: 600 }}>
                <AlertTriangle size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Reported Scene Hazard: Potential fire / fuel leak
              </div>
            )}

            {/* State Transition Controls */}
            <div style={{ borderTop: '1px solid var(--ops-divider)', paddingTop: 12, display: 'grid', gap: 8 }}>
              <div className="ops-sub-h">Assignment State Actions</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  className="gg-btn gg-btn--primary"
                  disabled={busy || !canAck}
                  onClick={() => onAction(() => api.responderAction({ action: 'ACKNOWLEDGE' }))}
                >
                  Acknowledge
                </button>
                <button
                  type="button"
                  className="gg-btn gg-btn--secondary"
                  disabled={busy || !canEnRoute}
                  onClick={() => onAction(() => api.responderAction({ action: 'EN_ROUTE' }))}
                >
                  <Navigation size={14} /> En Route
                </button>
                <button
                  type="button"
                  className="gg-btn gg-btn--primary"
                  disabled={busy || !canArrive}
                  onClick={() => onAction(() => api.responderAction({ action: 'ON_SCENE' }))}
                >
                  Arrived at Scene
                </button>
                <button
                  type="button"
                  className="gg-btn gg-btn--gold"
                  disabled={busy || !canComplete}
                  onClick={() => onAction(() => api.responderAction({ action: 'COMPLETE' }))}
                >
                  <CheckCircle2 size={14} /> Complete Assignment
                </button>
              </div>
              {!canComplete && !ra?.completed && (
                <div style={{ fontSize: '0.78rem', color: 'var(--ops-text-muted)' }}>
                  Completion is enabled only after arrival at scene is confirmed.
                </div>
              )}
            </div>
          </div>

          {/* Structured Responder Scene Assessment (Distinguishes Observed vs Unverified) */}
          <div className="ops-surface" style={{ padding: 20, display: 'grid', gap: 14 }}>
            <div style={{ borderBottom: '1px solid var(--ops-divider)', paddingBottom: 10 }}>
              <h2 className="ops-section-h">Structured Scene Observation</h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--ops-text-secondary)' }}>
                Leave fields blank if not yet observed — never force unverified estimates.
              </p>
            </div>

            <label style={{ display: 'grid', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Observed Victim Count (Optional)
              <input
                type="number"
                min="1"
                max="20"
                placeholder="Leave blank if unknown"
                value={obsVictims}
                onChange={(e) => setObsVictims(e.target.value)}
                style={{ padding: 8, borderRadius: 6, border: '1px solid var(--ops-divider-strong)' }}
              />
            </label>

            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>Observed Hazards</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {['Traffic Obstruction', 'Fuel Leak', 'Electrical Wire', 'Entrapment'].map((h) => (
                  <label key={h} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 6, background: 'var(--ops-surface-alt)', fontSize: '0.82rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={hazards.includes(h)} onChange={() => toggleHazard(h)} />
                    {h}
                  </label>
                ))}
              </div>
            </div>

            <label style={{ display: 'grid', gap: 4, fontSize: '0.84rem', fontWeight: 600 }}>
              Scene Notes for Dispatcher &amp; Ambulance
              <textarea
                rows={3}
                placeholder="Clear scene conditions, access lane, bleed control status..."
                value={sceneNotes}
                onChange={(e) => setSceneNotes(e.target.value)}
                style={{ padding: 8, borderRadius: 6, border: '1px solid var(--ops-divider-strong)' }}
              />
            </label>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="gg-btn gg-btn--primary"
                disabled={busy || !canUpdate}
                onClick={() =>
                  onAction(() =>
                    api.responderAction({
                      action: 'SCENE_UPDATE',
                      observed_victims: obsVictims ? Number(obsVictims) : null,
                      observed_hazards: hazards,
                      scene_notes: sceneNotes,
                    })
                  )
                }
              >
                Submit Scene Update
              </button>
              <button
                type="button"
                className="gg-btn gg-btn--coral"
                disabled={busy || !canUpdate}
                onClick={() =>
                  onAction(() =>
                    api.responderAction({
                      action: 'REQUEST_SUPPORT',
                      scene_notes: sceneNotes || 'Additional rescue support requested at scene',
                    })
                  )
                }
              >
                Request Additional Support
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
