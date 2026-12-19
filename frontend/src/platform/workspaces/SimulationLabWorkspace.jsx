import React from 'react';
import { Play, Pause, RotateCcw, ArrowRight } from 'lucide-react';

const SCENARIOS = [
  {
    id: 'crash',
    title: 'Highway collision scenario',
    purpose: 'Simulate a 6.4g highway crash at NH-48 KM 40.5 with 78° rollover tilt and 28s immobility.',
    preconditions: 'Standby or active corridor.',
    changes: 'Creates incident GG-2041, triggers CrashSense scoring and notifies Command Centre.',
    workspaces: 'Command Centre, Emergency Intake, Hospital Network',
    run: (api) => api.triggerCrash({ scenario: 'highway_crash', km_marker: 40.5 }),
  },
  {
    id: 'pothole',
    title: 'Pothole false alert scenario',
    purpose: 'Simulate a low-confidence 2.8g bump with active 20s user cancellation countdown.',
    preconditions: 'Standby corridor.',
    changes: 'Enters VERIFYING state; rider can confirm safety in Emergency Intake to dismiss.',
    workspaces: 'Emergency Intake, Command Centre',
    run: (api) => api.triggerCrash({ scenario: 'pothole_false_alert', km_marker: 41.2 }),
  },
  {
    id: 'duplicate',
    title: 'Duplicate bystander report scenario',
    purpose: 'Test spatial-temporal Incident Merge clustering without duplicating dispatch.',
    preconditions: 'Active incident (or creates one if none exists).',
    changes: 'Appends bystander source, increments victim count and updates confidence score.',
    workspaces: 'Command Centre, Emergency Intake, Response Intelligence',
    run: (api) =>
      api.bystanderReport({
        km_marker: 40.6,
        victim_count: 2,
        conscious: false,
        severe_bleeding: true,
        entrapment: false,
        fire_hazard: false,
        notes: 'Simulated bystander corroboration near KM 40.6',
      }),
  },
  {
    id: 'expiry',
    title: 'Test facility readiness expiry',
    purpose: 'Expire Hospital B Trauma Bay, Neurosurgery and ICU heartbeats.',
    preconditions: 'Any state.',
    changes: 'Turns expired capabilities to Unknown and recalculates Right Hospital Engine ranking.',
    workspaces: 'Hospital Network, Command Centre, Response Intelligence',
    run: (api) => api.expireHospital('HOSP-2'),
  },
  {
    id: 'degraded',
    title: 'Degraded network (Simulated SMS 2G)',
    purpose: 'Simulate low-bandwidth corridor transmission using compact 89-byte fallback packets.',
    preconditions: 'Any state.',
    changes: 'Switches transmission channel to SMS_FALLBACK.',
    workspaces: 'Network Diagnostics, Command Centre',
    run: (api) => api.setNetworkMode('DEGRADED', 'Simulation Lab'),
  },
  {
    id: 'offline',
    title: 'Offline network condition',
    purpose: 'Simulate total cellular dropout triggering store-and-forward packet queuing.',
    preconditions: 'Any state.',
    changes: 'New operational packets enter QUEUED state instead of false delivery.',
    workspaces: 'Network Diagnostics, Fleet Operations',
    run: (api) => api.setNetworkMode('OFFLINE', 'Simulation Lab'),
  },
  {
    id: 'recovery',
    title: 'Network recovery & packet flush',
    purpose: 'Restore online connectivity and idempotently retry queued packets.',
    preconditions: 'Offline or degraded mode with queued packets.',
    changes: 'Flushes QUEUED packets to ACKNOWLEDGED without duplicating incident records.',
    workspaces: 'Network Diagnostics, Response Intelligence',
    run: (api) => api.setNetworkMode('ONLINE', 'Simulation Lab'),
  },
];

export function SimulationLabWorkspace({ state, busy, onAction, api, onNavigate }) {
  const sim = state?.simulation || { paused: false, speed: 1.0 };
  const incident = state?.incident;

  return (
    <div>
      <div className="ops-ws-header">
        <div>
          <h1 className="ops-ws-title">Simulation Lab</h1>
          <p className="ops-ws-sub">
            Controlled evaluation workspace. Trigger scenarios, control simulation speed or reset baseline state.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="gg-btn gg-btn--secondary gg-btn--sm"
            disabled={busy}
            onClick={() => onAction(() => api.controlSimulation({ paused: !sim.paused }))}
          >
            {sim.paused ? <Play size={14} /> : <Pause size={14} />}
            {sim.paused ? 'Resume Sim Loop' : 'Pause Sim Loop'}
          </button>

          <button
            type="button"
            className="gg-btn gg-btn--secondary gg-btn--sm"
            disabled={busy}
            onClick={() => onAction(() => api.controlSimulation({ speed: sim.speed === 1.0 ? 2.0 : 1.0 }))}
          >
            Speed: {sim.speed}x
          </button>

          <button
            type="button"
            className="gg-btn gg-btn--coral gg-btn--sm"
            disabled={busy}
            onClick={() => onAction(() => api.resetDemo(false))}
          >
            <RotateCcw size={14} /> Reset Scenario
          </button>
        </div>
      </div>

      {/* Live Progression Status Strip */}
      <div className="ops-surface" style={{ padding: 14, marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ fontSize: '0.88rem' }}>
          <strong>Current Simulation State:</strong>{' '}
          <span className="gg-mono">
            {incident ? `${incident.code} (${incident.status}) · Confidence ${incident.confidence_score}%` : 'STANDBY (No active incident)'}
          </span>
          {' · '}
          <span className="gg-mono">Loop: {sim.paused ? 'PAUSED' : `RUNNING ${sim.speed}x`}</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="gg-btn gg-btn--secondary gg-btn--sm" onClick={() => onNavigate('/command-centre')}>
            Inspect Command Centre <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {/* Scenario Library Table */}
      <div className="ops-surface" style={{ overflowX: 'auto' }}>
        <table className="ops-table">
          <thead>
            <tr>
              <th>Scenario</th>
              <th>Purpose &amp; Expected State Change</th>
              <th>Preconditions &amp; Workspaces</th>
              <th>Control</th>
            </tr>
          </thead>
          <tbody>
            {SCENARIOS.map((sc) => (
              <tr key={sc.id}>
                <td><strong>{sc.title}</strong></td>
                <td>
                  <div>{sc.purpose}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ops-text-secondary)', marginTop: 3 }}>
                    Expected: {sc.changes}
                  </div>
                </td>
                <td style={{ fontSize: '0.82rem', color: 'var(--ops-text-secondary)' }}>
                  <div>Precondition: {sc.preconditions}</div>
                  <div>Affects: {sc.workspaces}</div>
                </td>
                <td>
                  <button
                    type="button"
                    className="gg-btn gg-btn--primary gg-btn--sm"
                    disabled={busy}
                    onClick={() => onAction(() => sc.run(api))}
                  >
                    <Play size={13} /> Run
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p style={{ marginTop: 12, fontSize: '0.8rem', color: 'var(--ops-text-muted)' }}>
        Reset policy: Reset restores incidents, unit assignments, timers, packet queues, traffic states
        and facility readiness to the deterministic baseline while preserving the persistent SQLite audit trail.
      </p>
    </div>
  );
}
