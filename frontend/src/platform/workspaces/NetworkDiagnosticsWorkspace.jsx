import React from 'react';
import { Wifi, WifiLow, WifiOff } from 'lucide-react';

export function NetworkDiagnosticsWorkspace({ state, busy, onAction, api }) {
  const packets = state?.packets || [];
  const mode = state?.network_mode || 'ONLINE';
  const lastSync = state?.last_sync_at ? new Date(state.last_sync_at).toLocaleTimeString() : '—';

  const queued = packets.filter((p) => p.status === 'QUEUED').length;
  const acked = packets.filter((p) => p.status === 'ACKNOWLEDGED').length;
  const delivered = packets.filter((p) => p.status === 'DELIVERED').length;
  const retried = packets.filter((p) => p.retried).length;

  return (
    <div>
      <div className="ops-ws-header">
        <div>
          <h1 className="ops-ws-title">Network Diagnostics · Rural Rescue Mesh</h1>
          <p className="ops-ws-sub">
            Inspect packet lifecycle, store-and-forward queue and simulated SMS fallback channels.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className={`gg-btn gg-btn--sm ${mode === 'ONLINE' ? 'gg-btn--primary' : 'gg-btn--secondary'}`} disabled={busy} onClick={() => onAction(() => api.setNetworkMode('ONLINE', 'Network Diagnostics'))}>
            <Wifi size={14} /> Online
          </button>
          <button type="button" className={`gg-btn gg-btn--sm ${mode === 'DEGRADED' ? 'gg-btn--gold' : 'gg-btn--secondary'}`} disabled={busy} onClick={() => onAction(() => api.setNetworkMode('DEGRADED', 'Network Diagnostics'))}>
            <WifiLow size={14} /> Simulated SMS 2G
          </button>
          <button type="button" className={`gg-btn gg-btn--sm ${mode === 'OFFLINE' ? 'gg-btn--coral' : 'gg-btn--secondary'}`} disabled={busy} onClick={() => onAction(() => api.setNetworkMode('OFFLINE', 'Network Diagnostics'))}>
            <WifiOff size={14} /> Offline
          </button>
        </div>
      </div>

      <div className="ops-metric-strip">
        <div className="ops-metric-cell">
          <div className="ops-metric-val">{mode}</div>
          <div className="ops-metric-lbl">Simulated Condition</div>
        </div>
        <div className="ops-metric-cell">
          <div className="ops-metric-val" style={{ fontSize: '1.35rem' }}>{lastSync}</div>
          <div className="ops-metric-lbl">Last Successful Sync</div>
        </div>
        <div className="ops-metric-cell">
          <div className="ops-metric-val">{queued}</div>
          <div className="ops-metric-lbl">Queued (Unacknowledged)</div>
        </div>
        <div className="ops-metric-cell">
          <div className="ops-metric-val">{delivered + acked}</div>
          <div className="ops-metric-lbl">Delivered / Acknowledged</div>
        </div>
        <div className="ops-metric-cell">
          <div className="ops-metric-val">{retried}</div>
          <div className="ops-metric-lbl">Idempotent Retries</div>
        </div>
      </div>

      <div className="ops-surface" style={{ overflowX: 'auto' }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--ops-divider)' }}>
          <h2 className="ops-sub-h">Packet Lifecycle (Created → Queued → Attempt → Delivered → Acknowledged)</h2>
        </div>

        <table className="ops-table">
          <thead>
            <tr>
              <th>Packet</th>
              <th>Channel</th>
              <th>Size</th>
              <th>Attempts</th>
              <th>State</th>
              <th>Compact Payload</th>
            </tr>
          </thead>
          <tbody>
            {packets.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--ops-text-secondary)', padding: 24 }}>
                  No transmissions yet. Run a scenario in Simulation Lab to observe packet flow.
                </td>
              </tr>
            ) : (
              packets.map((p) => (
                <tr key={p.packet_id}>
                  <td className="gg-mono"><strong>{p.packet_id}</strong></td>
                  <td className="gg-mono">{p.channel}{p.channel === 'SMS_FALLBACK' ? ' (Sim)' : ''}</td>
                  <td className="gg-mono">{p.byte_size} B (vs {p.json_equivalent_bytes} B)</td>
                  <td className="gg-mono">{p.attempts}{p.retried ? ' (retried)' : ''}</td>
                  <td className="gg-mono" style={{ fontWeight: 700, color: p.status === 'QUEUED' ? 'var(--ops-offline)' : 'var(--ops-confirmed)' }}>
                    {p.status}
                  </td>
                  <td><code className="gg-mono" style={{ fontSize: '0.75rem' }}>{p.payload}</code></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
