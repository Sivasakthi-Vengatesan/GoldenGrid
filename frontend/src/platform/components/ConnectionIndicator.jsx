import React, { useEffect, useState } from 'react';
import { Wifi, WifiLow, WifiOff, RefreshCw, AlertTriangle } from 'lucide-react';

export function ConnectionIndicator({ wsConnected, networkMode, lastSyncMs, serverTime }) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);

  const syncEpoch = lastSyncMs || (serverTime ? new Date(serverTime).getTime() : null);
  const syncLabel = syncEpoch ? new Date(syncEpoch).toLocaleTimeString() : '—';
  const isTimedOut = Boolean(syncEpoch && nowMs - syncEpoch > 30000);
  const isStale = !wsConnected || networkMode === 'OFFLINE' || isTimedOut;

  if (!wsConnected) {
    return (
      <span
        className="ops-pill ops-pill--warning"
        title={`Stale operational data — WebSocket reconnecting (Last sync ${syncLabel})`}
      >
        <RefreshCw size={13} aria-hidden="true" />
        <span>Stale · Reconnecting · {syncLabel}</span>
      </span>
    );
  }

  if (networkMode === 'OFFLINE') {
    return (
      <span
        className="ops-pill ops-pill--critical"
        title={`Stale operational data — Simulated offline condition (Last sync ${syncLabel})`}
      >
        <WifiOff size={13} aria-hidden="true" />
        <span>Stale · Offline · {syncLabel}</span>
      </span>
    );
  }

  if (isTimedOut) {
    return (
      <span
        className="ops-pill ops-pill--warning"
        title={`Operational data has not synced recently (Last sync ${syncLabel})`}
      >
        <AlertTriangle size={13} aria-hidden="true" />
        <span>Stale Data · Sync {syncLabel}</span>
      </span>
    );
  }

  if (networkMode === 'DEGRADED') {
    return (
      <span
        className="ops-status-text"
        style={{ color: 'var(--ops-warning)' }}
        title={`Simulated 2G degraded mode — SMS fallback active (Sync ${syncLabel})`}
      >
        <WifiLow size={14} aria-hidden="true" />
        <span>SMS 2G · Sync {syncLabel}</span>
      </span>
    );
  }

  return (
    <span
      className="ops-status-text"
      style={{ color: 'var(--ops-confirmed)' }}
      title={`WebSocket connected — Last sync ${syncLabel}`}
    >
      <Wifi size={14} aria-hidden="true" />
      <span>Connected</span>
      <span className="gg-mono" style={{ fontSize: '11.5px', fontWeight: 500, color: 'var(--ops-text-secondary)' }}>
        · Sync {syncLabel}
      </span>
    </span>
  );
}
