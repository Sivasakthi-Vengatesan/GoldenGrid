import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Ambulance,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Layers,
  Siren,
} from 'lucide-react';
import { CorridorMap } from '../CorridorMap';
import {
  deriveOperationalAlerts,
  formatElapsedTime,
  isIncidentActive,
  summarizeHospitalReadiness,
} from '../utils/operationalAlerts';

const WORKFLOW_STAGES = [
  { key: 'DETECTED', label: 'Incident Detection' },
  { key: 'ASSESSMENT', label: 'Emergency Assessment' },
  { key: 'DISPATCH', label: 'Ambulance Dispatch' },
  { key: 'HOSPITAL', label: 'Hospital Selection' },
  { key: 'TRAFFIC', label: 'Traffic Coordination' },
  { key: 'HANDOVER', label: 'Patient Handover' },
  { key: 'CLOSED', label: 'Incident Resolution' },
];

const CAP_SHORT_LABELS = {
  trauma_bay: 'Trauma',
  neurosurgery: 'Neuro',
  ct_scan: 'CT',
  icu_bed: 'ICU',
  blood_bank: 'Blood',
};

function resolveCurrentWorkflowStage(incident) {
  if (!incident) return -1;
  if (incident.status === 'CLOSED') return 6;
  if (incident.status === 'HANDED_OVER') return 5;
  if (incident.status === 'TRANSPORTING') return 4;
  if (incident.assigned_ambulance_id && !incident.selected_hospital_id) return 3;
  if (incident.assigned_ambulance_id && incident.selected_hospital_id) return 4;
  if (incident.verification_level !== 'UNVERIFIED' || incident.status === 'TRIAGED') return 2;
  if (incident.status === 'VERIFYING') return 1;
  return 0;
}

function summarizeHospitalRow(facility, incident) {
  const caps = Object.values(facility.capabilities || {});
  const unknownCaps = caps.filter((c) => c.status === 'UNKNOWN');
  const readyCaps = caps
    .filter((c) => c.status === 'READY')
    .map((c) => CAP_SHORT_LABELS[c.key] || c.name);
  const traumaUnavailable = caps.some((c) => c.key === 'trauma_bay' && c.status === 'UNAVAILABLE');

  let readiness = 'Ready';
  if (unknownCaps.length > 0) readiness = 'Unverified';
  else if (traumaUnavailable) readiness = 'Unavailable';
  else if (caps.some((c) => c.status === 'LIMITED' || c.status === 'UNAVAILABLE')) readiness = 'Partial';

  const verificationStatus = unknownCaps.length > 0 ? 'Expired' : 'Verified';
  const acceptanceStatus =
    incident && incident.selected_hospital_id === facility.id
      ? incident.hospital_acceptance
      : 'Standby';

  return {
    readiness,
    verificationStatus,
    acceptanceStatus,
    availableCapabilities: readyCaps.length > 0 ? readyCaps.join(', ') : 'None verified',
    isExpired: unknownCaps.length > 0,
  };
}

export function CommandCentreWorkspace({ state, busy, onAction, api, onNavigate }) {
  const [showEvidence, setShowEvidence] = useState(false);
  const [expandHospitalAlert, setExpandHospitalAlert] = useState(false);
  const [showOverride, setShowOverride] = useState(false);
  const [ambOverrideId, setAmbOverrideId] = useState('');
  const [ambOverrideReason, setAmbOverrideReason] = useState('');
  const [hospOverrideId, setHospOverrideId] = useState('');
  const [hospOverrideReason, setHospOverrideReason] = useState('');
  const [focusIncidentKey, setFocusIncidentKey] = useState(0);
  const [highlightQueue, setHighlightQueue] = useState(false);
  const actionReqRef = useRef(null);
  const incidentQueueRef = useRef(null);

  const incident = state?.incident;
  const resources = state?.resources || [];
  const facilities = state?.facilities || [];
  const junctions = state?.junctions || [];
  const ambRanks = state?.ambulance_rankings || [];
  const hospRanks = state?.hospital_rankings || [];

  const activeIncident = isIncidentActive(incident);
  const availableUnits = resources.filter((r) => r.status === 'AVAILABLE').length;
  const { verifiedFacilities, unverifiedFacilities } = summarizeHospitalReadiness(facilities);
  const alerts = deriveOperationalAlerts(state);

  // Consolidate hospital alerts into 1 summary entry + keep non-hospital alerts distinct
  const nonHospitalAlerts = alerts.filter((a) => a.kind !== 'HOSPITAL');
  const consolidatedAlertCount =
    nonHospitalAlerts.filter((a) => a.severity === 'CRITICAL').length +
    (unverifiedFacilities.length > 0 ? 1 : 0);

  const priorityRequests = junctions.filter((j) =>
    ['PRE_ALERT', 'ACKNOWLEDGED', 'GREEN_CORRIDOR'].includes(j.state)
  ).length;
  const greenCorridorCount = junctions.filter((j) => j.state === 'GREEN_CORRIDOR').length;

  const elapsedStr = activeIncident ? formatElapsedTime(state?.server_time, incident.created_at) : '—';
  const currentStageIdx = activeIncident ? resolveCurrentWorkflowStage(incident) : -1;

  const recAmb = ambRanks.find((a) => a.recommended) || ambRanks[0];
  const recHosp = hospRanks.find((h) => h.recommended && h.eligible) || hospRanks[0];
  const assignedAmb = resources.find((r) => r.id === incident?.assigned_ambulance_id);
  const assignedResp = resources.find((r) => r.id === incident?.assigned_responder_id);
  const selectedHospital = facilities.find((f) => f.id === incident?.selected_hospital_id);

  const severitySummary = incident
    ? [
        incident.severity_signals?.deceleration_g ? `${incident.severity_signals.deceleration_g}g` : null,
        `${incident.triage?.victim_count || 1} victim(s)`,
        incident.triage?.conscious === false ? 'Unconscious' : 'Conscious/Unk',
        incident.triage?.severe_bleeding ? 'Bleeding' : null,
        incident.triage?.entrapment ? 'Entrapment' : null,
        incident.triage?.fire_hazard ? 'Fire' : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  const hasActionRequired = unverifiedFacilities.length > 0 || nonHospitalAlerts.length > 0;

  return (
    <div>
      {/* Page Heading */}
      <div className="ops-ws-header">
        <div>
          <h1 className="ops-ws-title">Command Centre</h1>
          <p className="ops-ws-sub">
            NH-48 · Monitored Corridor KM 35 – 58
            {activeIncident ? ` · Active Incident ${incident.code}` : ''}
          </p>
        </div>
      </div>

      {/* 4 Essential Actionable KPI Cards */}
      <div className="ops-kpi-row">
        <button
          type="button"
          onClick={() => onNavigate('/intake')}
          className="ops-kpi-card"
          style={kpiButtonStyle}
          title="Open Emergency Intake"
        >
          <div className="ops-kpi-head">
            <span className="ops-kpi-label">Active Incidents</span>
            <Siren size={16} style={{ color: activeIncident ? 'var(--ops-critical)' : 'var(--ops-text-secondary)' }} aria-hidden="true" />
          </div>
          <div className="ops-kpi-value" style={activeIncident ? { color: 'var(--ops-critical)' } : undefined}>
            {activeIncident ? 1 : 0}
          </div>
          <div className="ops-kpi-desc" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{activeIncident ? `${incident.code} · ${elapsedStr}` : 'Standby'}</span>
            <span style={{ fontWeight: 600, color: 'var(--ops-text-primary)' }}>Intake →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/ambulance')}
          className="ops-kpi-card"
          style={kpiButtonStyle}
          title="Open Fleet Operations"
        >
          <div className="ops-kpi-head">
            <span className="ops-kpi-label">Available Response Units</span>
            <Ambulance size={16} style={{ color: availableUnits === resources.length ? 'var(--ops-confirmed)' : 'var(--ops-warning)' }} aria-hidden="true" />
          </div>
          <div className="ops-kpi-value">{availableUnits} / {resources.length}</div>
          <div className="ops-kpi-desc" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{availableUnits === resources.length ? 'All units ready' : `${availableUnits} available`}</span>
            <span style={{ fontWeight: 600, color: 'var(--ops-text-primary)' }}>Fleet →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/hospital')}
          className="ops-kpi-card"
          style={kpiButtonStyle}
          title="Open Hospital Network"
        >
          <div className="ops-kpi-head">
            <span className="ops-kpi-label">Hospital Readiness</span>
            <Building2 size={16} style={{ color: unverifiedFacilities.length === 0 ? 'var(--ops-confirmed)' : 'var(--ops-warning)' }} aria-hidden="true" />
          </div>
          <div className="ops-kpi-value">{verifiedFacilities.length} / {facilities.length}</div>
          <div className="ops-kpi-desc" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={unverifiedFacilities.length > 0 ? { color: 'var(--ops-warning)', fontWeight: 600 } : undefined}>
              {unverifiedFacilities.length === 0 ? 'All verified' : `${unverifiedFacilities.length} unverified`}
            </span>
            <span style={{ fontWeight: 600, color: 'var(--ops-text-primary)' }}>Hospitals →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            if (actionReqRef.current) {
              actionReqRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else {
              onNavigate('/hospital');
            }
          }}
          className="ops-kpi-card"
          style={kpiButtonStyle}
          title="Review Action Required alerts"
        >
          <div className="ops-kpi-head">
            <span className="ops-kpi-label">Critical Alerts</span>
            <AlertTriangle size={16} style={{ color: consolidatedAlertCount > 0 ? 'var(--ops-critical)' : 'var(--ops-text-secondary)' }} aria-hidden="true" />
          </div>
          <div className="ops-kpi-value" style={consolidatedAlertCount > 0 ? { color: 'var(--ops-critical)' } : undefined}>
            {consolidatedAlertCount}
          </div>
          <div className="ops-kpi-desc" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{consolidatedAlertCount === 0 ? 'No action required' : 'Action required'}</span>
            <span style={{ fontWeight: 600, color: 'var(--ops-text-primary)' }}>Review →</span>
          </div>
        </button>
      </div>

      {/* Dedicated Consolidated "Action Required" Section */}
      {hasActionRequired && (
        <section
          ref={actionReqRef}
          aria-label="Action Required"
          className="ops-surface"
          style={{ padding: 16, marginBottom: 20, borderLeft: '4px solid var(--ops-critical)' }}
        >
          <div className="ops-card-header" style={{ marginBottom: 10 }}>
            <h2 className="ops-sub-h" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--ops-critical)' }}>
              <AlertTriangle size={16} aria-hidden="true" />
              <span>Action Required</span>
            </h2>
          </div>

          <div style={{ display: 'grid', gap: 8 }}>
            {unverifiedFacilities.length > 0 && (
              <div className="ops-surface-alt" style={{ padding: '10px 12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--ops-text-primary)' }}>
                    {unverifiedFacilities.length} {unverifiedFacilities.length === 1 ? 'hospital requires' : 'hospitals require'} readiness verification.
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="gg-btn gg-btn--secondary gg-btn--sm"
                      onClick={() => setExpandHospitalAlert((v) => !v)}
                    >
                      {expandHospitalAlert ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      {expandHospitalAlert ? 'Hide Details' : 'Inspect Hospitals'}
                    </button>
                    <button
                      type="button"
                      className="gg-btn gg-btn--primary gg-btn--sm"
                      onClick={() => onNavigate('/hospital')}
                    >
                      Verify Readiness
                    </button>
                  </div>
                </div>

                {expandHospitalAlert && (
                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--ops-divider)', display: 'grid', gap: 6, fontSize: '12.5px' }}>
                    {unverifiedFacilities.map((uf) => (
                      <div key={uf.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                        <strong>{uf.name} ({uf.id.replace('HOSP-', 'H')})</strong>
                        <span style={{ color: 'var(--ops-warning)', fontWeight: 500 }}>
                          Expired (UNKNOWN): {uf.unknownCaps.map((c) => c.name).join(', ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {nonHospitalAlerts.map((al) => (
              <div
                key={al.id}
                className="ops-surface-alt"
                style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}
              >
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: al.severity === 'CRITICAL' ? 'var(--ops-critical)' : 'var(--ops-warning)' }}>
                    {al.title}
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--ops-text-secondary)' }}>{al.detail}</div>
                </div>
                {al.targetPath && (
                  <button
                    type="button"
                    className="gg-btn gg-btn--secondary gg-btn--sm"
                    onClick={() => onNavigate(al.targetPath)}
                  >
                    {al.actionLabel} <ArrowRight size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7-Stage Emergency Response Workflow (Active Incident Only) */}
      {activeIncident && (
        <div className="ops-surface" style={{ padding: '12px 16px', marginBottom: 20, overflowX: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(115px, 1fr))', gap: 8 }}>
            {WORKFLOW_STAGES.map((st, idx) => {
              const stageState = idx < currentStageIdx ? 'COMPLETED' : idx === currentStageIdx ? 'ACTIVE' : 'PENDING';
              const col =
                stageState === 'COMPLETED'
                  ? 'var(--ops-confirmed)'
                  : stageState === 'ACTIVE'
                  ? 'var(--ops-text-primary)'
                  : 'var(--ops-text-muted)';
              return (
                <div
                  key={st.key}
                  style={{
                    padding: '6px 8px',
                    borderTop: `3px solid ${
                      stageState === 'COMPLETED'
                        ? 'var(--ops-confirmed)'
                        : stageState === 'ACTIVE'
                        ? 'var(--ops-warning)'
                        : 'var(--ops-divider)'
                    }`,
                  }}
                >
                  <div className="gg-mono" style={{ fontSize: '10.5px', fontWeight: 600, color: col }}>
                    {stageState}
                  </div>
                  <div style={{ fontSize: '12.5px', fontWeight: 600, color: col }}>
                    {st.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Primary Operational Workspace: Corridor Digital Twin + Active Incident Queue */}
      <div className="ops-split-7">
        <div className="ops-col-4">
          <CorridorMap
            state={state}
            focusIncidentKey={focusIncidentKey}
            onSelectIncident={() => {
              setHighlightQueue(true);
              incidentQueueRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              setTimeout(() => setHighlightQueue(false), 1600);
            }}
          />
        </div>

        <div className="ops-col-3" ref={incidentQueueRef}>
          <section
            className="ops-surface"
            style={{
              padding: 20,
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              outline: highlightQueue ? '2px solid var(--ops-accent)' : 'none',
              transition: 'outline 180ms ease',
            }}
          >
            <div>
              <div className="ops-card-header">
                <h2 className="ops-card-title">
                  <Layers size={16} aria-hidden="true" />
                  <span>Incident Queue</span>
                </h2>
                {activeIncident && (
                  <span className="ops-pill ops-pill--critical gg-mono">{incident.code} · {elapsedStr}</span>
                )}
              </div>

              {!activeIncident ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '44px 16px',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      background: 'var(--ops-confirmed-bg)',
                      color: 'var(--ops-confirmed)',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <Check size={20} strokeWidth={2.5} aria-hidden="true" />
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--ops-text-primary)' }}>
                    No active incidents
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--ops-text-secondary)' }}>
                    Corridor is monitored. Active incidents will appear here.
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  <div
                    role="button"
                    tabIndex={0}
                    title="Focus map on active incident"
                    onClick={() => setFocusIncidentKey((v) => v + 1)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setFocusIncidentKey((v) => v + 1);
                      }
                    }}
                    style={{ borderBottom: '1px solid var(--ops-divider)', paddingBottom: 10, cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                      <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--ops-text-primary)' }}>{incident.title}</div>
                      <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--ops-accent)', whiteSpace: 'nowrap' }}>
                        Focus Map
                      </span>
                    </div>
                    <div style={{ fontSize: '12.5px', color: 'var(--ops-text-secondary)', marginTop: 3 }}>
                      {incident.location.label} · <span className="gg-mono">KM {incident.location.km_marker}</span>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gap: 8, fontSize: '13px' }}>
                    <div style={kvRowStyle}>
                      <span style={kvLabelStyle}>Incident ID</span>
                      <strong className="gg-mono">{incident.code}</strong>
                    </div>
                    <div style={kvRowStyle}>
                      <span style={kvLabelStyle}>Severity</span>
                      <strong style={{ textAlign: 'right' }}>{severitySummary}</strong>
                    </div>
                    <div style={kvRowStyle}>
                      <span style={kvLabelStyle}>Elapsed Time</span>
                      <strong className="gg-mono">{elapsedStr}</strong>
                    </div>
                    <div style={kvRowStyle}>
                      <span style={kvLabelStyle}>Response Status</span>
                      <strong className="gg-mono">{incident.status} · {incident.verification_level} ({incident.confidence_score}%)</strong>
                    </div>
                    <div style={kvRowStyle}>
                      <span style={kvLabelStyle}>Assigned Unit</span>
                      <strong className="gg-mono">
                        {assignedAmb
                          ? `${assignedAmb.callsign}${assignedResp ? ` + ${assignedResp.callsign}` : ''}`
                          : recAmb
                          ? `Rec: ${recAmb.callsign} (${recAmb.eta_to_scene_min}m)`
                          : 'Unassigned'}
                      </strong>
                    </div>
                    <div style={kvRowStyle}>
                      <span style={kvLabelStyle}>Hospital Selection</span>
                      <strong className="gg-mono">
                        {selectedHospital
                          ? `${selectedHospital.name.split('—')[0].trim()} (${incident.hospital_acceptance})`
                          : recHosp
                          ? `Rec: ${recHosp.hospital_name.split('—')[0].trim()} (${recHosp.total_treatment_delay_min}m)`
                          : 'Pending'}
                      </strong>
                    </div>
                    <div style={kvRowStyle}>
                      <span style={kvLabelStyle}>Traffic Coordination</span>
                      <strong className="gg-mono">
                        {greenCorridorCount > 0
                          ? `${greenCorridorCount} Green Active`
                          : priorityRequests > 0
                          ? `${priorityRequests} Priority Req`
                          : 'Normal Flow'}
                      </strong>
                    </div>
                  </div>

                  {/* Progressive Disclosure: Confidence Evidence */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowEvidence((v) => !v)}
                      style={{ background: 'none', border: 'none', padding: 0, display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '12.5px', fontWeight: 600, color: 'var(--ops-text-secondary)', cursor: 'pointer' }}
                    >
                      {showEvidence ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      Verification Factors ({incident.confidence_factors.length})
                    </button>

                    {showEvidence && (
                      <div style={{ marginTop: 8, display: 'grid', gap: 4, fontSize: '12px' }}>
                        {incident.confidence_factors.map((f) => (
                          <div key={f.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px', background: 'var(--ops-surface-alt)', borderRadius: 4 }}>
                            <span>{f.name}: {f.value}</span>
                            <strong className="gg-mono">{f.contribution > 0 ? `+${f.contribution}` : f.contribution}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Stage-Prioritized Dispatcher Actions */}
                  <div style={{ borderTop: '1px solid var(--ops-divider)', paddingTop: 12, display: 'grid', gap: 8 }}>
                    {incident.status === 'VERIFYING' && (
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="gg-btn gg-btn--primary gg-btn--sm"
                          disabled={busy}
                          onClick={() => onAction(() => api.verifyVoice('NEED_HELP'))}
                        >
                          Confirm Need Help
                        </button>
                        <button
                          type="button"
                          className="gg-btn gg-btn--secondary gg-btn--sm"
                          disabled={busy}
                          onClick={() => onAction(() => api.verifyVoice('CANCEL_OK'))}
                        >
                          Mark False Alert
                        </button>
                      </div>
                    )}

                    {recAmb && !incident.assigned_ambulance_id && (
                      <button
                        type="button"
                        className="gg-btn gg-btn--primary gg-btn--sm"
                        disabled={busy || (incident.verification_level === 'UNVERIFIED' && incident.confidence_score < 55)}
                        onClick={() =>
                          onAction(() =>
                            api.confirmDispatch({
                              ambulance_id: recAmb.resource_id,
                              responder_id: 'RESP-07',
                              is_override: false,
                            })
                          )
                        }
                      >
                        <CheckCircle2 size={14} /> Dispatch {recAmb.callsign} + RESP-07
                      </button>
                    )}

                    {recHosp && !incident.selected_hospital_id && (
                      <button
                        type="button"
                        className="gg-btn gg-btn--primary gg-btn--sm"
                        disabled={busy}
                        onClick={() =>
                          onAction(() =>
                            api.selectHospital({
                              hospital_id: recHosp.hospital_id,
                              is_override: false,
                            })
                          )
                        }
                      >
                        Pre-Alert {recHosp.hospital_name.split('—')[0]}
                      </button>
                    )}

                    {incident.status === 'HANDED_OVER' && (
                      <button
                        type="button"
                        className="gg-btn gg-btn--primary gg-btn--sm"
                        disabled={busy}
                        onClick={() => onAction(() => api.closeIncident())}
                      >
                        Complete &amp; Close Incident
                      </button>
                    )}

                    {/* Progressive Disclosure: Human Overrides */}
                    {(!incident.assigned_ambulance_id || !incident.selected_hospital_id) && (
                      <div>
                        <button
                          type="button"
                          onClick={() => setShowOverride((v) => !v)}
                          style={{ background: 'none', border: 'none', padding: 0, fontSize: '12px', fontWeight: 600, color: 'var(--ops-text-secondary)', cursor: 'pointer' }}
                        >
                          {showOverride ? 'Hide Manual Override' : 'Manual Override (Requires Reason)'}
                        </button>

                        {showOverride && (
                          <div style={{ marginTop: 8, display: 'grid', gap: 8 }}>
                            {!incident.assigned_ambulance_id && (
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                <select aria-label="Override ambulance unit" value={ambOverrideId} onChange={(e) => setAmbOverrideId(e.target.value)} style={compactInputStyle}>
                                  <option value="">Unit...</option>
                                  {ambRanks.map((a) => (
                                    <option key={a.resource_id} value={a.resource_id}>{a.callsign}</option>
                                  ))}
                                </select>
                                <input type="text" aria-label="Ambulance override reason" placeholder="Mandatory reason" value={ambOverrideReason} onChange={(e) => setAmbOverrideReason(e.target.value)} style={{ ...compactInputStyle, flex: 2 }} />
                                <button
                                  type="button"
                                  className="gg-btn gg-btn--secondary gg-btn--sm"
                                  disabled={busy || !ambOverrideId || !ambOverrideReason.trim()}
                                  onClick={() =>
                                    onAction(() =>
                                      api.confirmDispatch({
                                        ambulance_id: ambOverrideId,
                                        responder_id: 'RESP-07',
                                        is_override: true,
                                        override_reason: ambOverrideReason.trim(),
                                      })
                                    )
                                  }
                                >
                                  Override
                                </button>
                              </div>
                            )}
                            {!incident.selected_hospital_id && (
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                <select aria-label="Override hospital selection" value={hospOverrideId} onChange={(e) => setHospOverrideId(e.target.value)} style={compactInputStyle}>
                                  <option value="">Hospital...</option>
                                  {hospRanks.map((h) => (
                                    <option key={h.hospital_id} value={h.hospital_id}>{h.hospital_name}</option>
                                  ))}
                                </select>
                                <input type="text" aria-label="Hospital override reason" placeholder="Mandatory reason" value={hospOverrideReason} onChange={(e) => setHospOverrideReason(e.target.value)} style={{ ...compactInputStyle, flex: 2 }} />
                                <button
                                  type="button"
                                  className="gg-btn gg-btn--secondary gg-btn--sm"
                                  disabled={busy || !hospOverrideId || !hospOverrideReason.trim()}
                                  onClick={() =>
                                    onAction(() =>
                                      api.selectHospital({
                                        hospital_id: hospOverrideId,
                                        is_override: true,
                                        override_reason: hospOverrideReason.trim(),
                                      })
                                    )
                                  }
                                >
                                  Override
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 2 }}>
                      <button type="button" className="gg-btn gg-btn--secondary gg-btn--sm" onClick={() => onNavigate('/traffic-control')}>
                        Traffic Control
                      </button>
                      <button type="button" className="gg-btn gg-btn--secondary gg-btn--sm" onClick={() => onNavigate('/ambulance')}>
                        Digital Handover
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Operational Overviews: Response Units & Hospital Availability */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 16 }}>
        {/* Response Units Overview */}
        <section className="ops-surface" style={{ padding: 18, overflowX: 'auto' }}>
          <div className="ops-card-header">
            <h2 className="ops-card-title">
              <Ambulance size={16} aria-hidden="true" />
              <span>Response Units</span>
            </h2>
            <button type="button" onClick={() => onNavigate('/ambulance')} style={cardLinkStyle}>
              Fleet Operations <ArrowRight size={13} />
            </button>
          </div>

          <table className="ops-table">
            <thead>
              <tr>
                <th>Unit ID</th>
                <th>Availability</th>
                <th>Location</th>
                <th>Incident</th>
                <th>ETA</th>
              </tr>
            </thead>
            <tbody>
              {resources.map((r) => {
                const isAssigned = activeIncident && (incident.assigned_ambulance_id === r.id || incident.assigned_responder_id === r.id);
                const etaStr = r.eta_to_hospital_min
                  ? `${r.eta_to_hospital_min}m (Hosp)`
                  : r.eta_to_scene_min
                  ? `${r.eta_to_scene_min}m (Scene)`
                  : '—';
                return (
                  <tr key={r.id}>
                    <td><strong className="gg-mono">{r.callsign}</strong></td>
                    <td>
                      <span className={`ops-pill ${r.status === 'AVAILABLE' ? 'ops-pill--success' : 'ops-pill--warning'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="gg-mono">KM {r.location.km_marker}</td>
                    <td className="gg-mono">{isAssigned ? incident.code : '—'}</td>
                    <td className="gg-mono">{etaStr}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        {/* Hospital Availability Overview */}
        <section className="ops-surface" style={{ padding: 18, overflowX: 'auto' }}>
          <div className="ops-card-header">
            <h2 className="ops-card-title">
              <Building2 size={16} aria-hidden="true" />
              <span>Hospital Availability</span>
            </h2>
            <button type="button" onClick={() => onNavigate('/hospital')} style={cardLinkStyle}>
              Hospital Network <ArrowRight size={13} />
            </button>
          </div>

          <table className="ops-table">
            <thead>
              <tr>
                <th>Hospital</th>
                <th>Readiness</th>
                <th>Capabilities</th>
                <th>Verification</th>
                <th>Acceptance</th>
              </tr>
            </thead>
            <tbody>
              {facilities.map((fac) => {
                const info = summarizeHospitalRow(fac, activeIncident ? incident : null);
                const shortName = fac.name.split('—')[0].trim();
                return (
                  <tr key={fac.id}>
                    <td>
                      <strong>{shortName}</strong>
                    </td>
                    <td>
                      <span
                        className={`ops-pill ${
                          info.readiness === 'Ready'
                            ? 'ops-pill--success'
                            : info.readiness === 'Unavailable'
                            ? 'ops-pill--critical'
                            : 'ops-pill--warning'
                        }`}
                      >
                        {info.readiness}
                      </span>
                    </td>
                    <td style={{ fontSize: '12.5px', color: 'var(--ops-text-secondary)' }}>{info.availableCapabilities}</td>
                    <td className="gg-mono" style={{ color: info.isExpired ? 'var(--ops-warning)' : 'var(--ops-confirmed)', fontWeight: 600 }}>
                      {info.verificationStatus}
                    </td>
                    <td className="gg-mono">{info.acceptanceStatus}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

const kpiButtonStyle = {
  textAlign: 'left',
  cursor: 'pointer',
  width: '100%',
};

const kvRowStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  gap: 8,
};

const kvLabelStyle = {
  color: 'var(--ops-text-secondary)',
};

const compactInputStyle = {
  padding: '6px 8px',
  borderRadius: 6,
  border: '1px solid var(--ops-divider-strong)',
  background: 'var(--ops-surface)',
  color: 'var(--ops-text-primary)',
  fontSize: '12.5px',
  flex: '1 1 85px',
};

const cardLinkStyle = {
  background: 'none',
  border: 'none',
  padding: 0,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  fontSize: '12.5px',
  fontWeight: 600,
  color: 'var(--ops-text-primary)',
  cursor: 'pointer',
};
