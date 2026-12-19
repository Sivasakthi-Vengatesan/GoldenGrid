import React, { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { AuditExplorerWorkspace } from './AuditExplorerWorkspace';
import { NetworkDiagnosticsWorkspace } from './NetworkDiagnosticsWorkspace';

export function SettingsWorkspace({
  state,
  simulatedRole,
  onChangeRole,
  onNavigate,
  busy,
  onAction,
  api,
  initialTab = 'environment',
}) {
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const auditAuthorized = ['DISPATCHER', 'HOSPITAL', 'TRAFFIC', 'AMBULANCE', 'FIRST_RESPONDER'].includes(simulatedRole);

  return (
    <div>
      <div className="ops-ws-header">
        <div>
          <h1 className="ops-ws-title">Settings</h1>
          <p className="ops-ws-sub">
            Environment roles, audit ledger, and network diagnostics.
          </p>
        </div>

        <div role="tablist" aria-label="Settings sections" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            ['environment', 'Environment & Roles'],
            ['audit', 'Audit Explorer'],
            ['network', 'Network Diagnostics'],
          ].map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`gg-btn gg-btn--sm ${tab === id ? 'gg-btn--primary' : 'gg-btn--secondary'}`}
              onClick={() => setTab(id)}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {tab === 'environment' && (
        <div style={{ display: 'grid', gap: 16, maxWidth: 780 }}>
          <div className="ops-surface" style={{ padding: 20, display: 'grid', gap: 10 }}>
            <h2 className="ops-section-h">Demonstration Role Convenience</h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ops-text-secondary)' }}>
              Switching roles here demonstrates role-scoped visibility (such as blocking Emergency Medical
              Passport and Audit Explorer access for Bystander roles). It is an evaluation convenience,
              not production identity authentication.
            </p>
            <div>
              <select
                aria-label="Active demonstration role"
                value={simulatedRole}
                onChange={(e) => onChangeRole(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid var(--ops-divider-strong)', background: 'var(--ops-surface)', color: 'var(--ops-text-primary)', fontWeight: 600 }}
              >
                <option value="DISPATCHER">DISPATCHER</option>
                <option value="FIRST_RESPONDER">FIRST_RESPONDER</option>
                <option value="AMBULANCE">AMBULANCE</option>
                <option value="HOSPITAL">HOSPITAL</option>
                <option value="TRAFFIC">TRAFFIC</option>
                <option value="BYSTANDER">BYSTANDER (Restricted)</option>
              </select>
            </div>
          </div>

          <div className="ops-surface" style={{ padding: 20, display: 'grid', gap: 8 }}>
            <h2 className="ops-section-h">Emergency Services &amp; Synthetic Data Boundary</h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ops-text-secondary)' }}>
              {state?.safety_boundary} All GPS telemetry, NH-48 corridor geometry, hospital readiness
              statuses, SMS fallback packets and patient episode records are synthetic.
            </p>
            <div style={{ paddingTop: 6 }}>
              <button type="button" className="gg-btn gg-btn--secondary gg-btn--sm" onClick={() => onNavigate('/')}>
                Return to Public Website
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        auditAuthorized ? (
          <AuditExplorerWorkspace state={state} />
        ) : (
          <div className="ops-surface" style={{ padding: 24, display: 'flex', alignItems: 'center', gap: 12, color: 'var(--ops-critical)' }}>
            <ShieldAlert size={20} aria-hidden="true" />
            <div>
              <strong>Restricted Access:</strong> Audit Explorer requires an authorized operational role
              (current role: {simulatedRole}). Switch role in Settings or the top bar to inspect audit records.
            </div>
          </div>
        )
      )}

      {tab === 'network' && (
        auditAuthorized ? (
          <NetworkDiagnosticsWorkspace state={state} busy={busy} onAction={onAction} api={api} />
        ) : (
          <div className="ops-surface" style={{ padding: 24, display: 'flex', alignItems: 'center', gap: 12, color: 'var(--ops-critical)' }}>
            <ShieldAlert size={20} aria-hidden="true" />
            <div>
              <strong>Restricted Access:</strong> Network Diagnostics requires an authorized operational role.
            </div>
          </div>
        )
      )}
    </div>
  );
}
