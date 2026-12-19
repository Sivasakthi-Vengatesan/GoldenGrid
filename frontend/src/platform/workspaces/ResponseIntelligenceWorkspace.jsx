import React from 'react';

export function ResponseIntelligenceWorkspace({ state }) {
  const analytics = state?.analytics;
  const incident = state?.incident;
  const facilities = state?.facilities || [];
  const packets = state?.packets || [];
  const audit = state?.audit_log || [];
  const nowMs = state?.server_time ? new Date(state.server_time).getTime() : Date.now();

  const dur = analytics?.stage_durations || {};
  const t = analytics?.targets || {};

  // Historical 24h synthetic baseline + live session increments
  const liveCreated = audit.filter((a) => a.action === 'INCIDENT_CREATED').length;
  const liveMerged = audit.filter((a) => a.action === 'INCIDENT_MERGED').length;
  const liveVerified = audit.filter((a) => a.action === 'HELP_CONFIRMED' || a.action === 'NO_VOICE_RESPONSE').length;
  const totalReports24h = 12 + liveCreated + liveMerged;
  const verifiedReports24h = 11 + liveVerified;
  const bars24h = [
    { label: '00h', value: 1 },
    { label: '03h', value: 1.5 },
    { label: '06h', value: 2 },
    { label: '09h', value: 1.2 },
    { label: '12h', value: 1.8 },
    { label: '15h', value: 1.4 },
    { label: '18h', value: 2.1 },
    { label: '21h', value: 2.4 + Math.min(2, liveCreated + liveMerged) },
  ];
  const maxBar24h = Math.max(...bars24h.map((b) => b.value), 1);

  // Hospital readiness counts from actual facilities
  let readyCount = 0;
  let limitedCount = 0;
  let unavailableCount = 0;
  let unknownCount = 0;
  let expiredCount = 0;

  facilities.forEach((f) => {
    Object.values(f.capabilities || {}).forEach((c) => {
      const isExp = new Date(c.expires_at).getTime() <= nowMs;
      if (isExp) expiredCount += 1;
      if (c.status === 'UNKNOWN' || isExp) unknownCount += 1;
      else if (c.status === 'READY') readyCount += 1;
      else if (c.status === 'LIMITED') limitedCount += 1;
      else if (c.status === 'UNAVAILABLE') unavailableCount += 1;
    });
  });

  const incomingReports = incident ? incident.sources.length : 0;
  const uniqueIncidents = incident ? 1 : 0;
  const linkedDuplicates = Math.max(0, incomingReports - uniqueIncidents);

  return (
    <div>
      <div className="ops-ws-header">
        <div>
          <h1 className="ops-ws-title">Analytics</h1>
          <p className="ops-ws-sub">
            Merged Response Intelligence &amp; Corridor Analytics: stage timings, 24h response trends, network delivery, and hospital readiness.
          </p>
        </div>
      </div>

      {/* Historical Response Analytics (24h) */}
      <div className="ops-surface" style={{ padding: 20, marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
          <h2 className="ops-section-h">Response Analytics (24h Synthetic Baseline + Live Session)</h2>
          <span className="gg-mono" style={{ fontSize: '0.75rem', color: 'var(--ops-text-muted)' }}>
            Historical &amp; session telemetry
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 1.8fr) minmax(220px, 1fr)', gap: 20, alignItems: 'end' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 110, borderBottom: '1px solid var(--ops-divider)', paddingBottom: 6 }}>
            {bars24h.map((b, idx) => {
              const hPx = Math.max(16, Math.round((b.value / maxBar24h) * 84));
              return (
                <div key={b.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 36,
                      height: `${hPx}px`,
                      borderRadius: '4px 4px 0 0',
                      background: idx >= bars24h.length - 2 ? 'var(--ops-confirmed)' : '#86EFAC',
                    }}
                  />
                  <span className="gg-mono" style={{ fontSize: '11px', color: 'var(--ops-text-secondary)' }}>{b.label}</span>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
            <div className="ops-surface-alt" style={{ padding: 12 }}>
              <div className="ops-metric-val">{totalReports24h}</div>
              <div className="ops-metric-lbl">Total Reports</div>
            </div>
            <div className="ops-surface-alt" style={{ padding: 12 }}>
              <div className="ops-metric-val" style={{ color: 'var(--ops-confirmed)' }}>{verifiedReports24h}</div>
              <div className="ops-metric-lbl">Verified</div>
            </div>
            <div className="ops-surface-alt" style={{ padding: 12 }}>
              <div className="ops-metric-val" style={{ fontSize: '20px' }}>00:14:32</div>
              <div className="ops-metric-lbl">24h Avg Resp</div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
        {/* Actual Response Performance Timings */}
        <div className="ops-surface" style={{ padding: 18 }}>
          <h2 className="ops-sub-h" style={{ marginBottom: 12 }}>Response Performance (Actual Event Timestamps)</h2>
          <table className="ops-table">
            <thead>
              <tr>
                <th>Interval</th>
                <th>Measured</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Detection → Verification', dur.detect_to_verify_sec],
                ['Verification → Dispatch', dur.verify_to_dispatch_sec],
                ['Dispatch → Scene Arrival', dur.dispatch_to_scene_sec],
                ['Scene → Transport Start', dur.scene_to_transport_sec],
                ['Transport → Handover', dur.transport_to_handover_sec],
              ].map(([lbl, val]) => (
                <tr key={lbl}>
                  <td>{lbl}</td>
                  <td className="gg-mono">{val !== null && val !== undefined ? `${val}s` : 'Pending / Unavailable'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Network Reliability */}
        <div className="ops-surface" style={{ padding: 18 }}>
          <h2 className="ops-sub-h" style={{ marginBottom: 12 }}>Network Reliability (Rural Rescue Mesh)</h2>
          {packets.length === 0 ? (
            <div style={{ padding: '18px 0', color: 'var(--ops-text-secondary)', fontSize: '0.9rem' }}>
              No transmissions yet. Trigger a scenario in Simulation Lab to generate packet telemetry.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="ops-surface-alt" style={{ padding: 12 }}>
                <div className="ops-metric-val">{t.packets_total}</div>
                <div className="ops-metric-lbl">Attempted</div>
              </div>
              <div className="ops-surface-alt" style={{ padding: 12 }}>
                <div className="ops-metric-val">{t.packets_delivered} ({t.current_packet_delivery_pct}%)</div>
                <div className="ops-metric-lbl">Delivered / Ack</div>
              </div>
              <div className="ops-surface-alt" style={{ padding: 12 }}>
                <div className="ops-metric-val">{t.packets_queued}</div>
                <div className="ops-metric-lbl">Queued (Offline)</div>
              </div>
              <div className="ops-surface-alt" style={{ padding: 12 }}>
                <div className="ops-metric-val">{t.packets_retried} / {t.packets_failed}</div>
                <div className="ops-metric-lbl">Retried / Failed</div>
              </div>
            </div>
          )}
        </div>

        {/* Incident Merge Intelligence */}
        <div className="ops-surface" style={{ padding: 18 }}>
          <h2 className="ops-sub-h" style={{ marginBottom: 12 }}>Incident Merge Intelligence</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="ops-surface-alt" style={{ padding: 12 }}>
              <div className="ops-metric-val">{incomingReports}</div>
              <div className="ops-metric-lbl">Incoming Reports</div>
            </div>
            <div className="ops-surface-alt" style={{ padding: 12 }}>
              <div className="ops-metric-val">{uniqueIncidents}</div>
              <div className="ops-metric-lbl">Unique Incidents</div>
            </div>
            <div className="ops-surface-alt" style={{ padding: 12 }}>
              <div className="ops-metric-val">{linkedDuplicates}</div>
              <div className="ops-metric-lbl">Linked Duplicate Reports</div>
            </div>
            <div className="ops-surface-alt" style={{ padding: 12 }}>
              <div className="ops-metric-val">{incident && incident.verification_level === 'UNVERIFIED' ? 1 : 0}</div>
              <div className="ops-metric-lbl">Pending Verification</div>
            </div>
          </div>
        </div>

        {/* Hospital Readiness Intelligence */}
        <div className="ops-surface" style={{ padding: 18 }}>
          <h2 className="ops-sub-h" style={{ marginBottom: 12 }}>Hospital Readiness Intelligence</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="ops-surface-alt" style={{ padding: 12 }}>
              <div className="ops-metric-val">{readyCount + limitedCount}</div>
              <div className="ops-metric-lbl">Confirmed Ready / Limited</div>
            </div>
            <div className="ops-surface-alt" style={{ padding: 12 }}>
              <div className="ops-metric-val">{unknownCount}</div>
              <div className="ops-metric-lbl">Unknown Resources</div>
            </div>
            <div className="ops-surface-alt" style={{ padding: 12 }}>
              <div className="ops-metric-val">{expiredCount}</div>
              <div className="ops-metric-lbl">Expired Confirmations</div>
            </div>
            <div className="ops-surface-alt" style={{ padding: 12 }}>
              <div className="ops-metric-val">{unavailableCount}</div>
              <div className="ops-metric-lbl">Unavailable Resources</div>
            </div>
          </div>
        </div>
      </div>

      {/* Synthetic Golden Hour Comparison */}
      {analytics && (
        <div className="ops-surface" style={{ padding: 20, marginTop: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <h2 className="ops-section-h">Golden Hour Scenario Comparison (Synthetic Assumptions)</h2>
            <span className="gg-mono" style={{ fontSize: '0.75rem', color: 'var(--ops-text-muted)' }}>
              Not verified clinical outcomes
            </span>
          </div>

          <div style={{ display: 'grid', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 4 }}>
                <strong>Fragmented Response Scenario (with secondary transfer)</strong>
                <span className="gg-mono">{analytics.baseline.total_crash_to_appropriate_care_min} min</span>
              </div>
              <div style={{ height: 12, borderRadius: 4, background: '#EAEFEF', overflow: 'hidden' }}>
                <div style={{ width: '100%', height: '100%', background: '#DA674A' }} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 4 }}>
                <strong>GoldenGrid Coordinated Scenario</strong>
                <span className="gg-mono">{analytics.goldengrid.total_crash_to_appropriate_care_min} min</span>
              </div>
              <div style={{ height: 12, borderRadius: 4, background: '#EAEFEF', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(100, (analytics.goldengrid.total_crash_to_appropriate_care_min / analytics.baseline.total_crash_to_appropriate_care_min) * 100)}%`,
                    height: '100%',
                    background: '#39998E',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
