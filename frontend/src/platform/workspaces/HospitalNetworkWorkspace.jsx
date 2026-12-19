import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, Unlock } from 'lucide-react';

function statusColor(status) {
  if (status === 'READY') return 'var(--ops-confirmed)';
  if (status === 'LIMITED') return 'var(--ops-pending)';
  if (status === 'UNAVAILABLE') return 'var(--ops-critical)';
  return 'var(--ops-unknown)';
}

function statusLabel(status) {
  if (status === 'READY') return 'Available';
  if (status === 'LIMITED') return 'Limited';
  if (status === 'UNAVAILABLE') return 'Unavailable';
  return 'Unknown';
}

export function HospitalNetworkWorkspace({ state, busy, onAction, api, simulatedRole }) {
  const facilities = state?.facilities || [];
  const [selectedId, setSelectedId] = useState('HOSP-2');
  const [redirectReason, setRedirectReason] = useState('');
  const [unlockedPassport, setUnlockedPassport] = useState(null);

  const facility = facilities.find((f) => f.id === selectedId) || facilities[0];
  const incident = state?.incident;
  const rankings = state?.hospital_rankings || [];
  const nowMs = state?.server_time ? new Date(state.server_time).getTime() : Date.now();

  const handlePassportAccess = async () => {
    const res = await onAction(() => api.accessPassport('Dr. Arvind (ED Duty Officer)', simulatedRole));
    if (res?.accessed_passport) setUnlockedPassport(res.accessed_passport);
  };

  return (
    <div>
      <div className="ops-ws-header">
        <div>
          <h1 className="ops-ws-title">Hospital Network</h1>
          <p className="ops-ws-sub">
            Facility readiness matrix, Right Hospital Engine rationale and incoming case coordination.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 0.72fr) minmax(0, 1.5fr)', gap: 18, alignItems: 'start' }} className="ops-hosp-grid">
        {/* Facility Navigator */}
        <aside className="ops-surface" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--ops-divider)', fontWeight: 700, fontSize: '0.88rem' }}>
            Facility Navigator ({facilities.length})
          </div>
          {facilities.map((f) => {
            const caps = Object.values(f.capabilities || {});
            const readyCount = caps.filter((c) => c.status === 'READY').length;
            const incoming = incident && incident.selected_hospital_id === f.id ? 1 : 0;
            const selected = f.id === selectedId;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedId(f.id)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '12px 14px',
                  border: 'none',
                  borderBottom: '1px solid var(--ops-divider)',
                  borderLeft: selected ? '3px solid #39998E' : '3px solid transparent',
                  background: selected ? 'var(--ops-surface-alt)' : '#FFFFFF',
                  cursor: 'pointer',
                  display: 'grid',
                  gap: 4,
                }}
              >
                <strong style={{ fontSize: '0.9rem', color: 'var(--ops-text-primary)' }}>{f.name}</strong>
                <div style={{ fontSize: '0.78rem', color: 'var(--ops-text-secondary)' }}>
                  {f.tier} · {readyCount}/{caps.length} ready · {incoming} incoming
                </div>
              </button>
            );
          })}
        </aside>

        {/* Main Hospital Workspace */}
        <div style={{ display: 'grid', gap: 18 }}>
          {/* Resource Readiness Matrix Table */}
          {facility && (
            <div className="ops-surface" style={{ overflowX: 'auto' }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--ops-divider)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <h2 className="ops-section-h">{facility.name}</h2>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ops-text-secondary)' }}>
                    Resource Readiness Matrix · Expired resources automatically become Unknown
                  </div>
                </div>
              </div>

              <table className="ops-table">
                <thead>
                  <tr>
                    <th>Resource</th>
                    <th>Current State</th>
                    <th>Last Confirmation</th>
                    <th>Freshness / Expiry</th>
                    <th>Source / Role</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.values(facility.capabilities).map((cap) => {
                    const remSec = Math.max(0, Math.round((new Date(cap.expires_at).getTime() - nowMs) / 1000));
                    const isExpired = cap.status === 'UNKNOWN' || remSec === 0;
                    const effStatus = isExpired ? 'UNKNOWN' : cap.status;
                    return (
                      <tr key={cap.key}>
                        <td><strong>{cap.name}</strong></td>
                        <td>
                          <span className="ops-status-text" style={{ color: statusColor(effStatus) }}>
                            <span className="ops-dot" style={{ background: statusColor(effStatus) }} />
                            {statusLabel(effStatus)}
                          </span>
                        </td>
                        <td className="gg-mono">{new Date(cap.updated_at).toLocaleTimeString()}</td>
                        <td className="gg-mono" style={{ color: isExpired ? 'var(--ops-warning)' : 'var(--ops-text-secondary)' }}>
                          {isExpired ? 'Confirmation expired' : `${remSec}s remaining`}
                        </td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--ops-text-secondary)' }}>{cap.source}</td>
                        <td>
                          <button
                            type="button"
                            className="gg-btn gg-btn--secondary gg-btn--sm"
                            disabled={busy}
                            onClick={() =>
                              onAction(() =>
                                api.hospitalHeartbeat({
                                  hospital_id: facility.id,
                                  capability_key: cap.key,
                                  status: 'READY',
                                  ttl_seconds: 120,
                                })
                              )
                            }
                          >
                            Confirm Available
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Incoming Case Workspace */}
          <div className="ops-surface" style={{ padding: 18, display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--ops-divider)', paddingBottom: 10 }}>
              <h2 className="ops-section-h">Incoming Case Workspace</h2>
              {incident && (
                <span className="gg-mono" style={{ fontSize: '0.8rem', fontWeight: 700, color: incident.hospital_acceptance === 'ACCEPTED' ? 'var(--ops-confirmed)' : 'var(--ops-pending)' }}>
                  {incident.selected_hospital_id === facility?.id
                    ? `ACCEPTANCE: ${incident.hospital_acceptance}`
                    : `Recommended: ${rankings.find((r) => r.recommended)?.hospital_name?.split('—')[0] || 'Pending'}`}
                </span>
              )}
            </div>

            {!incident ? (
              <div style={{ color: 'var(--ops-text-secondary)', fontSize: '0.9rem' }}>
                No active pre-alerts for this facility.
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, fontSize: '0.86rem' }}>
                  <div><span style={{ color: 'var(--ops-text-secondary)' }}>Incident:</span> <strong className="gg-mono">{incident.code}</strong></div>
                  <div><span style={{ color: 'var(--ops-text-secondary)' }}>Ambulance:</span> <strong className="gg-mono">{incident.assigned_ambulance_id || 'Unassigned'}</strong></div>
                  <div><span style={{ color: 'var(--ops-text-secondary)' }}>Required:</span> <strong>{incident.triage.suspected_head_trauma ? 'Neurosurgery + CT + Trauma Bay' : 'Trauma Bay'}</strong></div>
                </div>

                {incident.handover_notes && (
                  <div className="ops-surface-alt" style={{ padding: 12, fontSize: '0.85rem' }}>
                    <strong>Handover ({incident.handover_delivery_state}):</strong> BP {incident.handover_notes.vitals_bp} · HR {incident.handover_notes.vitals_hr} · SpO2 {incident.handover_notes.vitals_spo2} · GCS {incident.handover_notes.gcs_score}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="gg-btn gg-btn--primary"
                    disabled={busy}
                    onClick={() => onAction(() => api.hospitalRespond({ hospital_id: facility.id, decision: 'ACCEPTED' }))}
                  >
                    <CheckCircle2 size={15} /> Accept Patient
                  </button>

                  <input
                    type="text"
                    aria-label="Redirect reason"
                    placeholder="Reason required to redirect..."
                    value={redirectReason}
                    onChange={(e) => setRedirectReason(e.target.value)}
                    style={{ padding: 8, borderRadius: 6, border: '1px solid var(--ops-divider-strong)', flex: '1 1 200px', fontSize: '0.86rem' }}
                  />
                  <button
                    type="button"
                    className="gg-btn gg-btn--coral gg-btn--sm"
                    disabled={busy || !redirectReason.trim()}
                    onClick={() => onAction(() => api.hospitalRespond({ hospital_id: facility.id, decision: 'REDIRECTED', reason: redirectReason.trim() }))}
                  >
                    Redirect
                  </button>
                </div>

                {/* Preparation Checklist */}
                <div style={{ borderTop: '1px solid var(--ops-divider)', paddingTop: 12 }}>
                  <div className="ops-sub-h" style={{ marginBottom: 8 }}>Preparation Checklist</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
                    {Object.entries(incident.hospital_prep_checklist || {}).map(([k, val]) => (
                      <label key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={val}
                          onChange={(e) => onAction(() => api.hospitalPrep({ hospital_id: facility.id, checklist_key: k, value: e.target.checked }))}
                        />
                        {k.replace(/_/g, ' ')}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Audited Emergency Medical Passport Access */}
                <div style={{ borderTop: '1px solid var(--ops-divider)', paddingTop: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <span className="ops-sub-h">Emergency Medical Passport (Authorised Role: {simulatedRole})</span>
                    <button type="button" className="gg-btn gg-btn--secondary gg-btn--sm" disabled={busy} onClick={handlePassportAccess}>
                      <Unlock size={14} /> Access Pre-Consented Record
                    </button>
                  </div>
                  {unlockedPassport && (
                    <div style={{ marginTop: 8, padding: 10, borderRadius: 6, background: 'var(--ops-confirmed-bg)', fontSize: '0.84rem' }}>
                      <strong>{unlockedPassport.temp_patient_tag}</strong> · Blood: {unlockedPassport.blood_group} · Allergies: {unlockedPassport.allergies.join(', ')} (Audit access #{unlockedPassport.access_count})
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Right Hospital Engine Candidate Comparison */}
          <div className="ops-surface" style={{ overflowX: 'auto' }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--ops-divider)' }}>
              <h2 className="ops-sub-h">Right Hospital Engine · Candidate Comparison (Human Review Required)</h2>
            </div>
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Facility</th>
                  <th>Transport</th>
                  <th>Total Delay</th>
                  <th>Freshness / Missing</th>
                  <th>Engine Rationale</th>
                </tr>
              </thead>
              <tbody>
                {rankings.map((r) => (
                  <tr key={r.hospital_id}>
                    <td><strong>{r.hospital_name}</strong>{r.recommended ? ' (Recommended)' : ''}</td>
                    <td className="gg-mono">{r.travel_time_min}m ({r.distance_km} km)</td>
                    <td className="gg-mono"><strong>{r.total_treatment_delay_min}m</strong></td>
                    <td style={{ fontSize: '0.82rem', color: r.stale_fields.length ? 'var(--ops-warning)' : 'var(--ops-text-secondary)' }}>
                      {r.stale_fields.length ? (
                        <>
                          <AlertTriangle size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                          Unknown: {r.stale_fields.join(', ')}
                        </>
                      ) : r.missing_capabilities.length ? (
                        `Missing: ${r.missing_capabilities.join(', ')}`
                      ) : (
                        'Confirmed current'
                      )}
                    </td>
                    <td style={{ fontSize: '0.82rem' }}>{r.reasons[0]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .ops-hosp-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
