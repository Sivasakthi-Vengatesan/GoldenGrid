export const TERMINAL_INCIDENT_STATUSES = ['FALSE_ALERT', 'CANCELLED', 'CLOSED'];

export function isIncidentActive(incident) {
  return Boolean(incident && !TERMINAL_INCIDENT_STATUSES.includes(incident.status));
}

export function formatElapsedTime(serverTime, createdAt) {
  if (!serverTime || !createdAt) return '—';
  const sec = Math.max(0, Math.floor((new Date(serverTime).getTime() - new Date(createdAt).getTime()) / 1000));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}m ${String(rem).padStart(2, '0')}s`;
}

export function summarizeHospitalReadiness(facilities = []) {
  let confirmedCapabilities = 0;
  const unverifiedFacilities = [];
  const verifiedFacilities = [];

  for (const fac of facilities) {
    const caps = Object.values(fac.capabilities || {});
    const readyCount = caps.filter((c) => c.status === 'READY').length;
    confirmedCapabilities += readyCount;

    const unknownCaps = caps.filter((c) => c.status === 'UNKNOWN');
    if (unknownCaps.length > 0) {
      unverifiedFacilities.push({
        id: fac.id,
        name: fac.name.split('—')[0].trim(),
        unknownCaps,
      });
    } else {
      verifiedFacilities.push(fac);
    }
  }

  return {
    confirmedCapabilities,
    verifiedFacilities,
    unverifiedFacilities,
  };
}

export function deriveOperationalAlerts(state) {
  if (!state) return [];
  const alerts = [];
  const incident = state.incident;
  const active = isIncidentActive(incident);
  const facilities = state.facilities || [];
  const packets = state.packets || [];

  if (active) {
    if (incident.verification_level === 'UNVERIFIED' || incident.status === 'DETECTED' || incident.status === 'VERIFYING') {
      alerts.push({
        id: `inc-verify-${incident.id}`,
        kind: 'EMERGENCY',
        severity: 'CRITICAL',
        title: `${incident.code} awaiting verification (${incident.confidence_score}%)`,
        detail: incident.location?.label || `NH-48 KM ${incident.location?.km_marker}`,
        targetPath: '/intake',
        actionLabel: 'Intake',
      });
    } else if (!incident.assigned_ambulance_id) {
      alerts.push({
        id: `inc-dispatch-${incident.id}`,
        kind: 'EMERGENCY',
        severity: 'CRITICAL',
        title: `${incident.code} requires unit dispatch`,
        detail: `${incident.triage?.victim_count || 1} victim(s) · Assign ambulance & responder`,
        targetPath: null,
        actionLabel: null,
      });
    }

    if (incident.hospital_acceptance === 'REDIRECTED') {
      alerts.push({
        id: `inc-redirect-${incident.id}`,
        kind: 'EMERGENCY',
        severity: 'CRITICAL',
        title: `Hospital redirect on ${incident.code}`,
        detail: 'Select an alternate verified trauma facility',
        targetPath: '/hospital',
        actionLabel: 'Hospitals',
      });
    }

    if (incident.triage?.fire_hazard || incident.triage?.entrapment) {
      const hazards = [
        incident.triage.fire_hazard && 'Fire hazard',
        incident.triage.entrapment && 'Entrapment',
      ]
        .filter(Boolean)
        .join(' & ');
      alerts.push({
        id: `inc-hazard-${incident.id}`,
        kind: 'EMERGENCY',
        severity: 'CRITICAL',
        title: `Critical hazard: ${hazards}`,
        detail: `${incident.code} · ${incident.location?.label || `KM ${incident.location?.km_marker}`}`,
        targetPath: '/responder',
        actionLabel: 'Responder',
      });
    }
  }

  const { unverifiedFacilities } = summarizeHospitalReadiness(facilities);
  for (const uf of unverifiedFacilities) {
    alerts.push({
      id: `hosp-unknown-${uf.id}`,
      kind: 'HOSPITAL',
      severity: 'CRITICAL',
      title: `${uf.name} readiness unverified`,
      detail: `${uf.unknownCaps.map((c) => c.name).join(', ')} expired (UNKNOWN — not available)`,
      targetPath: '/hospital',
      actionLabel: 'Hospital Network',
    });
  }

  if (state.network_mode === 'OFFLINE') {
    const queued = packets.filter((p) => p.status === 'QUEUED').length;
    alerts.push({
      id: 'net-offline',
      kind: 'CONNECTIVITY',
      severity: 'CRITICAL',
      title: 'Corridor network OFFLINE',
      detail: `Store-and-forward active (${queued} queued packet${queued === 1 ? '' : 's'})`,
      targetPath: '/network',
      actionLabel: 'Network',
    });
  } else if (state.network_mode === 'DEGRADED') {
    alerts.push({
      id: 'net-degraded',
      kind: 'CONNECTIVITY',
      severity: 'WARNING',
      title: 'Degraded 2G / SMS fallback active',
      detail: 'Transmitting compact 89-byte fallback packets',
      targetPath: '/network',
      actionLabel: 'Network',
    });
  }

  return alerts;
}

const TECHNICAL_TIMELINE_ACTIONS = new Set([
  'HEARTBEAT_EXPIRED',
  'HOSPITAL_HEARTBEAT_EXPIRED',
  'NETWORK_CONDITION_CHANGED',
]);

export function filterOperationalTimeline(timeline = []) {
  return timeline.filter((ev) => !TECHNICAL_TIMELINE_ACTIONS.has(ev.action));
}
