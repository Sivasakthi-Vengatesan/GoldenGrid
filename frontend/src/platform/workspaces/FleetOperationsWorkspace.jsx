import React, { useState } from 'react';
import { Navigation, Send, CheckCircle2, AlertTriangle } from 'lucide-react';
import { CorridorMap } from '../CorridorMap';

export function FleetOperationsWorkspace({ state, busy, onAction, api, simulatedRole }) {
  const [viewMode, setViewMode] = useState('coordination'); // coordination | driver | clinical
  const [bp, setBp] = useState('');
  const [hr, setHr] = useState('');
  const [spo2, setSpo2] = useState('');
  const [gcs, setGcs] = useState('');
  const [interventions, setInterventions] = useState([]);
  const [voiceNote, setVoiceNote] = useState('');
  const [reviewed, setReviewed] = useState(false);
  const [valError, setValError] = useState(null);

  const incident = state?.incident;
  const resources = state?.resources || [];
  const ambulances = resources.filter((r) => r.resource_type !== 'COMMUNITY_RESPONDER');
  const activeAmbId = incident?.assigned_ambulance_id || 'AMB-ALS-104';
  const activeAmb = ambulances.find((a) => a.id === activeAmbId) || ambulances[0];
  const destHosp = (state?.facilities || []).find((f) => f.id === incident?.selected_hospital_id);
  const junctions = state?.junctions || [];
  const nextJunction = junctions.find((j) => ['GREEN_CORRIDOR', 'PRE_ALERT', 'ACKNOWLEDGED'].includes(j.state));

  const clinicalAuthorized = ['DISPATCHER', 'AMBULANCE', 'HOSPITAL', 'FIRST_RESPONDER'].includes(simulatedRole);

  const toggleIntervention = (item) => {
    setInterventions((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const handleHandoverSubmit = async () => {
    setValError(null);
    if (hr && !/^\d{2,3}$/.test(hr.trim())) {
      setValError('Heart rate must be a numeric value in bpm (or leave blank if unknown).');
      return;
    }
    if (spo2 && (!/^\d{2,3}$/.test(spo2.trim()) || Number(spo2) > 100)) {
      setValError('SpO2 must be a percentage between 0 and 100 (or leave blank if unknown).');
      return;
    }
    await onAction(() =>
      api.submitHandover({
        resource_id: activeAmb.id,
        vitals_bp: bp.trim() || 'Unknown',
        vitals_hr: hr.trim() ? `${hr.trim()} bpm` : 'Unknown',
        vitals_spo2: spo2.trim() ? `${spo2.trim()}%` : 'Unknown',
        gcs_score: gcs.trim() || 'Unknown',
        interventions,
        voice_note_transcript: voiceNote.trim(),
      })
    );
  };

  return (
    <div>
      <div className="ops-ws-header">
        <div>
          <h1 className="ops-ws-title">Fleet Operations</h1>
          <p className="ops-ws-sub">
            Switch between dispatch fleet coordination, driver-safe navigation and clinical crew handover.
          </p>
        </div>

        <div role="tablist" aria-label="Fleet workspace modes" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            ['coordination', 'Fleet Coordination'],
            ['driver', 'Driver-Safe View'],
            ['clinical', 'Clinical Handover'],
          ].map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={viewMode === id}
              className={`gg-btn gg-btn--sm ${viewMode === id ? 'gg-btn--primary' : 'gg-btn--secondary'}`}
              onClick={() => setViewMode(id)}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* MODE 1: Fleet Coordination View */}
      {viewMode === 'coordination' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <CorridorMap state={state} />
          <div className="ops-surface" style={{ overflowX: 'auto' }}>
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Capabilities</th>
                  <th>Assigned Incident</th>
                  <th>Location</th>
                  <th>Destination</th>
                  <th>Comms</th>
                  <th>Status / ETA</th>
                </tr>
              </thead>
              <tbody>
                {ambulances.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.callsign}</strong><div className="gg-mono" style={{ fontSize: '0.74rem', color: 'var(--ops-text-muted)' }}>{a.resource_type}</div></td>
                    <td>{a.capabilities.join(', ')}</td>
                    <td className="gg-mono">{incident && incident.assigned_ambulance_id === a.id ? incident.code : '—'}</td>
                    <td className="gg-mono">KM {a.location.km_marker}</td>
                    <td>{incident && incident.assigned_ambulance_id === a.id && destHosp ? destHosp.name : '—'}</td>
                    <td className="gg-mono">{state.network_mode}</td>
                    <td className="gg-mono">
                      <strong>{a.status}</strong>
                      {a.eta_to_hospital_min ? ` · Hosp ETA ${a.eta_to_hospital_min}m` : a.eta_to_scene_min ? ` · Scene ETA ${a.eta_to_scene_min}m` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODE 2: Driver-Safe View (Zero Medical Forms, Large Typography) */}
      {viewMode === 'driver' && (
        <div className="ops-surface" style={{ padding: 'clamp(22px, 4vw, 36px)', maxWidth: 780 }}>
          {!incident || incident.assigned_ambulance_id !== activeAmb?.id ? (
            <div>
              <h2 className="ops-section-h">Unit {activeAmb?.callsign} · Available</h2>
              <p style={{ color: 'var(--ops-text-secondary)' }}>No active route assigned. Keep vehicle staged at {activeAmb?.location?.label}.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 20 }}>
              <div style={{ borderBottom: '1px solid var(--ops-divider)', paddingBottom: 14 }}>
                <div className="gg-mono" style={{ fontSize: '0.82rem', color: 'var(--ops-text-muted)' }}>
                  DRIVER-SAFE NAVIGATION · {activeAmb.callsign}
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', color: 'var(--ops-text-primary)', marginTop: 4 }}>
                  {activeAmb.status === 'TRANSPORTING' && destHosp
                    ? `Proceed to ${destHosp.name}`
                    : `Proceed to ${incident.location.label}`}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                <div className="ops-surface-alt" style={{ padding: 14 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ops-text-secondary)' }}>Remaining Distance</div>
                  <div className="ops-metric-val">
                    {activeAmb.status === 'TRANSPORTING' && destHosp
                      ? `${Math.abs(destHosp.location.km_marker - activeAmb.location.km_marker).toFixed(1)} km`
                      : `${Math.abs(incident.location.km_marker - activeAmb.location.km_marker).toFixed(1)} km`}
                  </div>
                </div>
                <div className="ops-surface-alt" style={{ padding: 14 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ops-text-secondary)' }}>Estimated Arrival</div>
                  <div className="ops-metric-val">
                    {activeAmb.status === 'TRANSPORTING'
                      ? `${activeAmb.eta_to_hospital_min ?? '—'} min`
                      : `${activeAmb.eta_to_scene_min ?? '—'} min`}
                  </div>
                </div>
                <div className="ops-surface-alt" style={{ padding: 14 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ops-text-secondary)' }}>Next Junction Priority</div>
                  <div style={{ fontWeight: 700, fontSize: '1.02rem', marginTop: 4 }}>
                    <Navigation size={15} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    {nextJunction ? `${nextJunction.name} (${nextJunction.state})` : 'Normal traffic flow'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {['EN_ROUTE', 'ON_SCENE', 'TRANSPORTING', 'AVAILABLE'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`gg-btn gg-btn--lg ${activeAmb.status === st ? 'gg-btn--primary' : 'gg-btn--secondary'}`}
                    disabled={busy || (st === 'TRANSPORTING' && !incident.selected_hospital_id)}
                    onClick={() => onAction(() => api.updateAmbulanceStatus({ resource_id: activeAmb.id, status: st }))}
                  >
                    {st === 'AVAILABLE' ? 'Mark Arrived / Handed Over' : st.replace('_', ' ')}
                  </button>
                ))}
              </div>
              {!incident.selected_hospital_id && (
                <div style={{ fontSize: '0.82rem', color: 'var(--ops-warning)' }}>
                  Transport mode requires a receiving hospital selected by Command Centre.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 3: Separate Authorized Clinical Crew Handover View */}
      {viewMode === 'clinical' && (
        <div className="ops-surface" style={{ padding: 24, maxWidth: 820 }}>
          {!clinicalAuthorized ? (
            <div style={{ color: 'var(--ops-critical)', fontWeight: 600 }}>
              <AlertTriangle size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Restricted: Clinical handover workspace is only accessible to authorized ambulance, responder, hospital or dispatch roles.
            </div>
          ) : !incident ? (
            <div style={{ color: 'var(--ops-text-secondary)' }}>No active incident for clinical handover.</div>
          ) : (
            <div style={{ display: 'grid', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--ops-divider)', paddingBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <h2 className="ops-section-h">Clinical Handover · {incident.code}</h2>
                  <div style={{ fontSize: '0.84rem', color: 'var(--ops-text-secondary)' }}>
                    Receiving Hospital: {destHosp ? destHosp.name : 'Not yet selected (required before sending)'}
                  </div>
                </div>
                <span className="gg-mono" style={{ fontSize: '0.8rem', fontWeight: 700, color: incident.handover_delivery_state === 'QUEUED' ? 'var(--ops-warning)' : 'var(--ops-confirmed)' }}>
                  STATE: {incident.handover_delivery_state}
                </span>
              </div>

              {valError && (
                <div role="alert" style={{ padding: 10, borderRadius: 6, background: 'var(--ops-critical-bg)', color: 'var(--ops-critical)', fontSize: '0.86rem' }}>
                  {valError}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
                <label style={{ display: 'grid', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                  Blood Pressure (mmHg)
                  <input placeholder="e.g. 92/58 or Unknown" value={bp} onChange={(e) => setBp(e.target.value)} style={inputStyle} />
                </label>
                <label style={{ display: 'grid', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                  Heart Rate (bpm)
                  <input placeholder="e.g. 118 or blank" value={hr} onChange={(e) => setHr(e.target.value)} style={inputStyle} />
                </label>
                <label style={{ display: 'grid', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                  SpO2 (%)
                  <input placeholder="e.g. 91 or blank" value={spo2} onChange={(e) => setSpo2(e.target.value)} style={inputStyle} />
                </label>
                <label style={{ display: 'grid', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                  GCS Score
                  <input placeholder="e.g. 9/15 or Unknown" value={gcs} onChange={(e) => setGcs(e.target.value)} style={inputStyle} />
                </label>
              </div>

              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: 6 }}>Interventions Performed</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {['C-Spine Immobilisation', 'Airway / O2', 'IV Access + Fluids', 'Bleed Control'].map((item) => (
                    <label key={item} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 6, background: 'var(--ops-surface-alt)', fontSize: '0.82rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={interventions.includes(item)} onChange={() => toggleIntervention(item)} />
                      {item}
                    </label>
                  ))}
                </div>
              </div>

              <label style={{ display: 'grid', gap: 4, fontSize: '0.82rem', fontWeight: 600 }}>
                Clinical Observations / Voice Transcript
                <textarea rows={2} placeholder="Mechanism, neurological status, allergies noted..." value={voiceNote} onChange={(e) => setVoiceNote(e.target.value)} style={inputStyle} />
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', fontWeight: 600 }}>
                <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} />
                I have reviewed observations and destination hospital before transmission.
              </label>

              <div>
                <button
                  type="button"
                  className="gg-btn gg-btn--primary"
                  disabled={busy || !reviewed || !incident.selected_hospital_id || incident.handover_submitted}
                  onClick={handleHandoverSubmit}
                >
                  <Send size={15} />{' '}
                  {incident.handover_submitted ? 'Handover Already Transmitted' : 'Review and send handover'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const inputStyle = {
  padding: '8px 10px',
  borderRadius: 6,
  border: '1px solid var(--ops-divider-strong)',
  fontSize: '0.88rem',
};
