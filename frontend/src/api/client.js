import { useCallback, useEffect, useRef, useState } from 'react';

async function apiJson(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      msg = err.detail || msg;
    } catch {
      // ignore parse failure
    }
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  getState: () => apiJson('/api/state'),
  resetDemo: (seedIncident = false) =>
    apiJson(`/api/demo/reset?seed_incident=${seedIncident}`, { method: 'POST' }),
  controlSimulation: (payload) =>
    apiJson('/api/demo/control', { method: 'POST', body: JSON.stringify(payload) }),
  triggerCrash: (payload) =>
    apiJson('/api/demo/crash', { method: 'POST', body: JSON.stringify(payload) }),
  verifyVoice: (response) =>
    apiJson('/api/incident/verify-voice', { method: 'POST', body: JSON.stringify({ response }) }),
  bystanderReport: (payload) =>
    apiJson('/api/incident/bystander-report', { method: 'POST', body: JSON.stringify(payload) }),
  updateTriage: (payload) =>
    apiJson('/api/incident/triage', { method: 'POST', body: JSON.stringify(payload) }),
  confirmDispatch: (payload) =>
    apiJson('/api/dispatch/confirm', { method: 'POST', body: JSON.stringify(payload) }),
  responderAction: (payload) =>
    apiJson('/api/responder/action', { method: 'POST', body: JSON.stringify(payload) }),
  closeIncident: (actor = 'Dispatcher Meera (112/Control)') =>
    apiJson(`/api/incident/close?actor=${encodeURIComponent(actor)}`, { method: 'POST' }),
  selectHospital: (payload) =>
    apiJson('/api/hospital/select', { method: 'POST', body: JSON.stringify(payload) }),
  hospitalRespond: (payload) =>
    apiJson('/api/hospital/respond', { method: 'POST', body: JSON.stringify(payload) }),
  hospitalPrep: (payload) =>
    apiJson('/api/hospital/prep', { method: 'POST', body: JSON.stringify(payload) }),
  hospitalHeartbeat: (payload) =>
    apiJson('/api/hospital/heartbeat', { method: 'POST', body: JSON.stringify(payload) }),
  expireHospital: (hospitalId = 'HOSP-2') =>
    apiJson(`/api/hospital/expire?hospital_id=${encodeURIComponent(hospitalId)}`, { method: 'POST' }),
  updateAmbulanceStatus: (payload) =>
    apiJson('/api/ambulance/status', { method: 'POST', body: JSON.stringify(payload) }),
  submitHandover: (payload) =>
    apiJson('/api/handover', { method: 'POST', body: JSON.stringify(payload) }),
  accessPassport: (actor = 'Dr. Arvind (ED)', role = 'HOSPITAL') =>
    apiJson(`/api/passport/access?actor=${encodeURIComponent(actor)}&role=${encodeURIComponent(role)}`, {
      method: 'POST',
    }),
  overrideJunction: (payload) =>
    apiJson('/api/traffic/override', { method: 'POST', body: JSON.stringify(payload) }),
  setNetworkMode: (mode, actor = 'System / Demo Operator') =>
    apiJson('/api/network/mode', { method: 'POST', body: JSON.stringify({ mode, actor }) }),
  simulateHospitalRank: (payload) =>
    apiJson('/api/hospitals/simulate-rank', { method: 'POST', body: JSON.stringify(payload) }),
  getGeoConfig: () => apiJson('/api/geo/config'),
  getGeoHospitals: () => apiJson('/api/geo/hospitals'),
  getGeoInfrastructure: () => apiJson('/api/geo/infrastructure'),
  getGeoRoute: ({ originLat, originLng, destLat, destLng, alternatives = true }) => {
    const qs = new URLSearchParams({
      origin_lat: String(originLat),
      origin_lng: String(originLng),
      dest_lat: String(destLat),
      dest_lng: String(destLng),
      alternatives: alternatives ? 'true' : 'false',
    });
    return apiJson(`/api/geo/route?${qs.toString()}`);
  },
};

export function useGoldenGridState(enabled = true) {
  const [state, setState] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [lastClientSyncAt, setLastClientSyncAt] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const wsRef = useRef(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api.getState();
      setState(data);
      setLastClientSyncAt(Date.now());
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let reconnectTimer = null;

    refresh();

    const connect = () => {
      if (cancelled) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!cancelled) setWsConnected(true);
      };
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === 'state' && msg.data && !cancelled) {
            setState(msg.data);
            setLastClientSyncAt(Date.now());
          }
        } catch {
          // ignore malformed frames
        }
      };
      ws.onclose = () => {
        if (!cancelled) {
          setWsConnected(false);
          reconnectTimer = setTimeout(connect, 2000);
        }
      };
      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) wsRef.current.close();
    };
  }, [enabled, refresh]);

  const runAction = useCallback(async (fn) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fn();
      if (res && res.server_time) {
        setState(res);
        setLastClientSyncAt(Date.now());
      }
      return res;
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setBusy(false);
    }
  }, []);

  return { state, setState, wsConnected, lastClientSyncAt, error, setError, busy, runAction, refresh };
}
