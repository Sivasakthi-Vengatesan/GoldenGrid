import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  Polyline,
  CircleMarker,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet';
import {
  ZoomIn,
  ZoomOut,
  LocateFixed,
  Maximize2,
  Minimize2,
  Layers,
  ChevronDown,
  AlertTriangle,
  X,
} from 'lucide-react';
import { api } from '../api/client';

const DEFAULT_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const DEFAULT_ATTRIBUTION = '&copy; OpenStreetMap contributors';
const DEFAULT_CENTER = [13.1866, 77.2926];
const DEFAULT_BOUNDS = [
  [13.112, 77.205],
  [13.262, 77.382],
];

const LAYER_ITEMS = [
  { key: 'corridor', label: 'Monitored corridor' },
  { key: 'incidents', label: 'Active incidents' },
  { key: 'ambulances', label: 'Ambulances' },
  { key: 'responders', label: 'First responders' },
  { key: 'hospitals', label: 'Hospitals' },
  { key: 'routes', label: 'Emergency routes' },
  { key: 'traffic', label: 'Traffic coordination' },
  { key: 'junctions', label: 'Junctions & feeder roads' },
];

function escHtml(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractLatLngPositions(geom) {
  if (!geom) return [];
  if (Array.isArray(geom)) return geom;
  if (Array.isArray(geom.coordinates)) {
    return geom.coordinates
      .filter((pt) => Array.isArray(pt) && pt.length >= 2)
      .map(([lng, lat]) => [lat, lng]);
  }
  return [];
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatClock(iso, fallbackNowMs) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const ageSec = fallbackNowMs ? Math.max(0, Math.round((fallbackNowMs - d.getTime()) / 1000)) : null;
  const hhmmss = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return ageSec !== null ? `${hhmmss} (${ageSec}s ago)` : hhmmss;
}

function formatElapsed(incident) {
  if (!incident?.created_at) return '00:00';
  const sec = Math.max(0, Math.floor((Date.now() - new Date(incident.created_at).getTime()) / 1000));
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function makeIncidentIcon(code, score) {
  const label = escHtml(`${code || 'INC'} · ${score ?? 0}%`);
  return L.divIcon({
    className: 'gg-osm-div-icon',
    iconSize: [120, 44],
    iconAnchor: [60, 22],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;pointer-events:auto;">
        <div style="background:#0F172A;color:#FFFFFF;font-family:'IBM Plex Mono',monospace;font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;white-space:nowrap;box-shadow:0 2px 6px rgba(15,23,42,0.28);margin-bottom:3px;">
          ${label}
        </div>
        <div style="width:16px;height:16px;border-radius:999px;background:#DC2626;border:2.5px solid #FFFFFF;box-shadow:0 0 0 5px rgba(220,38,38,0.25);"></div>
      </div>
    `,
  });
}

function makeUnitIcon(res, isSelected) {
  const isResp = res.resource_type === 'COMMUNITY_RESPONDER';
  const isAvail = res.status === 'AVAILABLE';
  const isTrans = res.status === 'TRANSPORTING';
  const borderCol = isSelected
    ? '#0F172A'
    : isTrans
    ? '#0F766E'
    : isAvail
    ? '#16805D'
    : '#D97706';
  const badgeBg = isTrans ? '#CCFBF1' : isAvail ? '#DDF3E6' : '#FEF3C7';
  const ring = isSelected ? 'box-shadow:0 0 0 3px rgba(15,23,42,0.35);' : '';
  const callsign = escHtml(res.callsign);

  if (isResp) {
    return L.divIcon({
      className: 'gg-osm-div-icon',
      iconSize: [90, 38],
      iconAnchor: [45, 16],
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;">
          <div style="width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-bottom:14px solid #F59E0B;filter:drop-shadow(0 1px 2px rgba(15,23,42,0.45));"></div>
          <div style="margin-top:2px;background:#FFFFFF;border:1px solid ${borderCol};border-radius:4px;padding:1px 5px;font-family:'IBM Plex Mono',monospace;font-size:9.5px;font-weight:700;color:#15242D;${ring}">
            ${callsign}
          </div>
        </div>
      `,
    });
  }

  return L.divIcon({
    className: 'gg-osm-div-icon',
    iconSize: [96, 38],
    iconAnchor: [48, 15],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;">
        <div style="display:inline-flex;align-items:center;gap:4px;background:#FFFFFF;border:1.8px solid ${borderCol};border-radius:5px;padding:2px 6px;box-shadow:0 2px 5px rgba(15,23,42,0.2);${ring}">
          <span style="width:7px;height:7px;border-radius:2px;background:${borderCol};display:inline-block;"></span>
          <span style="font-family:'IBM Plex Mono',monospace;font-size:10px;font-weight:700;color:#15242D;background:${badgeBg};padding:0 3px;border-radius:2px;">
            ${callsign}
          </span>
        </div>
      </div>
    `,
  });
}

function makeHospitalIcon({ tag, label, isTarget, isVerified, isUnknownOsm }) {
  const bg = isTarget ? '#0F172A' : isUnknownOsm ? '#F8FAFC' : isVerified ? '#FFFFFF' : '#FEF3C7';
  const border = isTarget ? '#0F172A' : isUnknownOsm ? '#64748B' : isVerified ? '#16805D' : '#D97706';
  const crossCol = isTarget ? '#FFFFFF' : isUnknownOsm ? '#64748B' : '#DC2626';
  const txtCol = isTarget ? '#FFFFFF' : '#15242D';
  const safeTag = escHtml(tag);
  const safeLabel = escHtml(label);

  return L.divIcon({
    className: 'gg-osm-div-icon',
    iconSize: [140, 44],
    iconAnchor: [70, 14],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;">
        <div style="display:inline-flex;align-items:center;gap:4px;background:${bg};border:1.6px solid ${border};border-radius:5px;padding:2px 6px;box-shadow:0 2px 6px rgba(15,23,42,0.18);">
          <span style="color:${crossCol};font-weight:800;font-size:12px;line-height:1;">+</span>
          <span style="font-family:'IBM Plex Mono',monospace;font-size:10px;font-weight:700;color:${txtCol};">${safeTag}</span>
        </div>
        <div style="margin-top:2px;background:rgba(255,255,255,0.92);border:1px solid #DCE3E7;border-radius:3px;padding:0 4px;font-size:9.5px;font-weight:600;color:#15242D;max-width:136px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
          ${safeLabel}
        </div>
      </div>
    `,
  });
}

function MapController({
  corridorBounds,
  fitTrigger,
  focusIncidentCoords,
  focusIncidentKey,
  expanded,
  mapRef,
}) {
  const map = useMap();
  const initialFitDoneRef = useRef(false);
  const lastFocusKeyRef = useRef(0);

  useEffect(() => {
    mapRef.current = map;
  }, [map, mapRef]);

  useEffect(() => {
    if (corridorBounds && !initialFitDoneRef.current) {
      map.fitBounds(corridorBounds, { padding: [26, 26], animate: false });
      initialFitDoneRef.current = true;
    }
  }, [map, corridorBounds]);

  useEffect(() => {
    if (fitTrigger > 0 && corridorBounds) {
      map.fitBounds(corridorBounds, { padding: [26, 26], animate: true });
    }
  }, [map, fitTrigger, corridorBounds]);

  useEffect(() => {
    if (focusIncidentKey > 0 && focusIncidentKey !== lastFocusKeyRef.current && focusIncidentCoords) {
      lastFocusKeyRef.current = focusIncidentKey;
      map.setView(focusIncidentCoords, Math.max(map.getZoom(), 14), { animate: true });
    }
  }, [map, focusIncidentKey, focusIncidentCoords]);

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 120);
    return () => clearTimeout(timer);
  }, [map, expanded]);

  return null;
}

export function CorridorMap({
  state,
  focusIncidentKey = 0,
  onSelectIncident = null,
}) {
  const [expanded, setExpanded] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [fitTrigger, setFitTrigger] = useState(0);

  const [layers, setLayers] = useState({
    corridor: true,
    incidents: true,
    ambulances: true,
    responders: true,
    hospitals: true,
    routes: true,
    traffic: true,
    junctions: true,
  });

  const [geoConfig, setGeoConfig] = useState(null);
  const [geoConfigError, setGeoConfigError] = useState(null);
  const [osmHospitalsState, setOsmHospitalsState] = useState({
    loading: true,
    status: 'loading',
    hospitals: [],
    error: null,
  });
  const [osmInfraState, setOsmInfraState] = useState({
    loading: true,
    status: 'loading',
    geojson: null,
    error: null,
  });

  const [routesState, setRoutesState] = useState({
    loading: false,
    error: null,
    legs: [],
  });

  const mapRef = useRef(null);
  const routeCacheRef = useRef(new Map());

  const incident = state?.incident || null;
  const resources = state?.resources || [];
  const facilities = state?.facilities || [];
  const junctions = state?.junctions || [];
  const rankings = state?.hospital_rankings || [];
  const ambRankings = state?.ambulance_rankings || [];
  const networkMode = state?.network_mode || 'ONLINE';
  const simNowMs = state?.simulation_now ? new Date(state.simulation_now).getTime() : Date.now();

  const recHospId =
    incident?.selected_hospital_id ||
    rankings.find((h) => h.recommended)?.hospital_id ||
    null;

  // Fetch geo config, OSM hospitals (Overpass cached), and OSM infrastructure once on mount
  useEffect(() => {
    let cancelled = false;

    api
      .getGeoConfig()
      .then((cfg) => {
        if (!cancelled) setGeoConfig(cfg);
      })
      .catch((err) => {
        if (!cancelled) setGeoConfigError(err.message || 'Corridor geometry unavailable');
      });

    api
      .getGeoHospitals()
      .then((res) => {
        if (!cancelled) {
          setOsmHospitalsState({
            loading: false,
            status: res.status || 'ok',
            hospitals: res.hospitals || [],
            error: res.error || res.warning || null,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setOsmHospitalsState({
            loading: false,
            status: 'unavailable',
            hospitals: [],
            error: err.message || 'Overpass hospital query unavailable',
          });
        }
      });

    api
      .getGeoInfrastructure()
      .then((res) => {
        if (!cancelled) {
          setOsmInfraState({
            loading: false,
            status: res.status || 'ok',
            geojson: res.geojson || null,
            error: res.error || null,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setOsmInfraState({
            loading: false,
            status: 'unavailable',
            geojson: null,
            error: err.message || 'Overpass infrastructure query unavailable',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Determine route legs to query from OSRM
  const activeAmb = useMemo(() => {
    if (!incident) return null;
    if (incident.assigned_ambulance_id) {
      return resources.find((r) => r.id === incident.assigned_ambulance_id) || null;
    }
    const recId = ambRankings.find((a) => a.recommended)?.resource_id;
    return (
      resources.find((r) => r.id === recId) ||
      resources.find((r) => r.resource_type !== 'COMMUNITY_RESPONDER' && r.status === 'AVAILABLE') ||
      null
    );
  }, [incident, resources, ambRankings]);

  const activeResp = useMemo(() => {
    if (!incident) return null;
    if (incident.assigned_responder_id) {
      return resources.find((r) => r.id === incident.assigned_responder_id) || null;
    }
    return resources.find((r) => r.resource_type === 'COMMUNITY_RESPONDER') || null;
  }, [incident, resources]);

  const targetHospital = useMemo(() => {
    if (!incident || !recHospId) return null;
    return facilities.find((f) => f.id === recHospId) || null;
  }, [incident, facilities, recHospId]);

  // Build stable route keys quantized to 3 decimals (~110m) so 1s WS ticks don't hammer OSRM
  const routeSpecs = useMemo(() => {
    if (!incident?.location) return [];
    const specs = [];
    const incLat = incident.location.lat;
    const incLng = incident.location.lng;

    if (activeAmb?.location && !['HANDED_OVER', 'CLOSED'].includes(incident.status)) {
      const transporting = activeAmb.status === 'TRANSPORTING' && targetHospital?.location;
      if (transporting) {
        specs.push({
          id: 'amb-to-hospital',
          label: `${activeAmb.callsign} → ${targetHospital.name.split('—')[0].trim()}`,
          originLabel: activeAmb.callsign,
          destLabel: targetHospital.name.split('—')[0].trim(),
          color: '#0F766E',
          originLat: activeAmb.location.lat,
          originLng: activeAmb.location.lng,
          destLat: targetHospital.location.lat,
          destLng: targetHospital.location.lng,
        });
      } else {
        specs.push({
          id: 'amb-to-incident',
          label: `${activeAmb.callsign} → ${incident.code}`,
          originLabel: activeAmb.callsign,
          destLabel: `${incident.code} (KM ${incident.location.km_marker})`,
          color: '#16805D',
          originLat: activeAmb.location.lat,
          originLng: activeAmb.location.lng,
          destLat: incLat,
          destLng: incLng,
        });
      }
    }

    if (activeResp?.location && activeAmb?.status !== 'TRANSPORTING') {
      specs.push({
        id: 'resp-to-incident',
        label: `${activeResp.callsign} → ${incident.code}`,
        originLabel: activeResp.callsign,
        destLabel: `${incident.code} (KM ${incident.location.km_marker})`,
        color: '#D97706',
        originLat: activeResp.location.lat,
        originLng: activeResp.location.lng,
        destLat: incLat,
        destLng: incLng,
      });
    }

    if (targetHospital?.location && activeAmb?.status !== 'TRANSPORTING') {
      specs.push({
        id: 'incident-to-hospital',
        label: `${incident.code} → ${targetHospital.name.split('—')[0].trim()}`,
        originLabel: `${incident.code} (KM ${incident.location.km_marker})`,
        destLabel: targetHospital.name.split('—')[0].trim(),
        color: '#1D4ED8',
        originLat: incLat,
        originLng: incLng,
        destLat: targetHospital.location.lat,
        destLng: targetHospital.location.lng,
      });
    }

    return specs.map((s) => ({
      ...s,
      cacheKey: `${s.id}:${s.originLat.toFixed(3)},${s.originLng.toFixed(3)}->${s.destLat.toFixed(3)},${s.destLng.toFixed(3)}`,
    }));
  }, [incident, activeAmb, activeResp, targetHospital]);

  const routeSignature = routeSpecs.map((s) => s.cacheKey).join('|');

  useEffect(() => {
    if (!routeSpecs.length) {
      setRoutesState({ loading: false, error: null, legs: [] });
      return;
    }

    let cancelled = false;
    const loadRoutes = async () => {
      setRoutesState((prev) => ({ ...prev, loading: true, error: null }));
      const settled = await Promise.all(
        routeSpecs.map(async (spec) => {
          const cached = routeCacheRef.current.get(spec.cacheKey);
          if (cached) {
            return { spec, res: cached };
          }
          try {
            const res = await api.getGeoRoute({
              originLat: spec.originLat,
              originLng: spec.originLng,
              destLat: spec.destLat,
              destLng: spec.destLng,
              alternatives: true,
            });
            if (res.status === 'ok') {
              routeCacheRef.current.set(spec.cacheKey, res);
            }
            return { spec, res };
          } catch (err) {
            return {
              spec,
              res: { status: 'unavailable', error: err.message || 'OSRM route unavailable', routes: [] },
            };
          }
        })
      );

      if (cancelled) return;
      const firstErr = settled.find((item) => item.res?.status !== 'ok')?.res?.error || null;
      setRoutesState({
        loading: false,
        error: firstErr,
        legs: settled,
      });
    };

    loadRoutes();
    return () => {
      cancelled = true;
    };
  }, [routeSignature]); // eslint-disable-line react-hooks/exhaustive-deps

  // Deduplicate Overpass hospitals against GoldenGrid monitored hospitals (within 400m)
  const unverifiedOsmHospitals = useMemo(() => {
    return (osmHospitalsState.hospitals || []).filter((oh) => {
      return !facilities.some((mf) => {
        if (!mf.location) return false;
        const dist = haversineKm(oh.lat, oh.lng, mf.location.lat, mf.location.lng);
        return dist < 0.45;
      });
    });
  }, [osmHospitalsState.hospitals, facilities]);

  const greenCount = junctions.filter((j) => j.state === 'GREEN_CORRIDOR').length;
  const preAlertCount = junctions.filter((j) => ['PRE_ALERT', 'ACKNOWLEDGED'].includes(j.state)).length;
  const trafficStatusLabel =
    greenCount > 0
      ? `Traffic: ${greenCount} Green Corridor (Simulated)`
      : preAlertCount > 0
      ? `Traffic: ${preAlertCount} Priority Pre-Alert (Simulated)`
      : 'Traffic: Normal Flow (Simulated)';

  const selectedVehicle = resources.find((r) => r.id === selectedVehicleId) || null;
  const corridorBounds = geoConfig?.corridor_geojson?.bounds || DEFAULT_BOUNDS;
  const tileUrl = geoConfig?.tile_url || DEFAULT_TILE_URL;
  const tileAttribution = geoConfig?.tile_attribution || DEFAULT_ATTRIBUTION;

  const focusIncidentCoords = useMemo(() => {
    if (!incident?.location) return null;
    return [incident.location.lat, incident.location.lng];
  }, [incident?.location?.lat, incident?.location?.lng]);

  const corridorFeatures = useMemo(() => {
    if (!geoConfig?.corridor_geojson?.features) return null;
    return geoConfig.corridor_geojson;
  }, [geoConfig]);

  const primaryAmbRoute = routesState.legs.find(
    (l) => l.spec.id === 'amb-to-incident' || l.spec.id === 'amb-to-hospital'
  )?.res?.routes?.[0];
  const primaryHospRoute = routesState.legs.find(
    (l) => l.spec.id === 'incident-to-hospital'
  )?.res?.routes?.[0];

  const getAssignmentLabel = (res) => {
    if (!incident) return 'Unassigned (Idle)';
    if (res.id === incident.assigned_ambulance_id || res.id === incident.assigned_responder_id) {
      return `${incident.code} (${incident.status})`;
    }
    return 'Standby';
  };

  const getDestinationLabel = (res) => {
    if (!incident) return 'NH-48 Patrol Sector';
    if (res.status === 'TRANSPORTING' && targetHospital) {
      return targetHospital.name.split('—')[0].trim();
    }
    if (res.id === incident.assigned_ambulance_id || res.id === incident.assigned_responder_id) {
      return `${incident.location.label} (KM ${incident.location.km_marker})`;
    }
    return '—';
  };

  const getEtaLabel = (res) => {
    if (res.status === 'TRANSPORTING' && res.eta_to_hospital_min !== null && res.eta_to_hospital_min !== undefined) {
      return `${res.eta_to_hospital_min} min to hospital (corridor sim)`;
    }
    if (res.eta_to_scene_min !== null && res.eta_to_scene_min !== undefined) {
      return `${res.eta_to_scene_min} min to scene`;
    }
    if (primaryAmbRoute && activeAmb?.id === res.id) {
      return `~${primaryAmbRoute.duration_min} min (OSRM baseline)`;
    }
    return 'Available immediately';
  };

  return (
    <div
      className={`ops-surface ${expanded ? 'ops-map--fullscreen' : ''}`}
      style={{
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Essential Map Header & Controls */}
      <div
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid var(--ops-divider)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          background: 'var(--ops-surface)',
          position: 'relative',
          zIndex: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Layers size={18} style={{ color: 'var(--ops-text-primary)', flexShrink: 0 }} aria-hidden="true" />
          <div>
            <h2 className="ops-section-h" style={{ fontSize: '15.5px' }}>Corridor Digital Twin</h2>
            <div style={{ fontSize: '12px', color: 'var(--ops-text-secondary)', marginTop: 1 }}>
              NH-48 KM 35–58 · OpenStreetMap Geography + Synthetic Operational Telemetry
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span
            className={`ops-pill ${
              greenCount > 0 ? 'ops-pill--success' : preAlertCount > 0 ? 'ops-pill--warning' : 'ops-pill--neutral'
            }`}
          >
            {trafficStatusLabel}
          </span>

          {/* Layers Dropdown (8 toggles) */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setLayersOpen((v) => !v)}
              aria-expanded={layersOpen}
              style={ctrlBtnStyle}
            >
              <Layers size={14} aria-hidden="true" />
              <span>Layers</span>
              <ChevronDown size={13} aria-hidden="true" />
            </button>
            {layersOpen && (
              <div className="ops-map-layers-menu">
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--ops-text-secondary)', padding: '2px 6px 4px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Map Layers
                </div>
                {LAYER_ITEMS.map(({ key, label }) => (
                  <label
                    key={key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '5px 6px',
                      fontSize: '12.5px',
                      cursor: 'pointer',
                      borderRadius: 5,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(layers[key])}
                      onChange={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            title="Zoom in"
            aria-label="Zoom in"
            onClick={() => mapRef.current?.zoomIn()}
            style={ctrlBtnStyle}
          >
            <ZoomIn size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Zoom out"
            aria-label="Zoom out"
            onClick={() => mapRef.current?.zoomOut()}
            style={ctrlBtnStyle}
          >
            <ZoomOut size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Fit monitored corridor"
            aria-label="Fit monitored corridor"
            onClick={() => setFitTrigger((v) => v + 1)}
            style={ctrlBtnStyle}
          >
            <LocateFixed size={14} aria-hidden="true" />
            <span>Fit</span>
          </button>
          <button
            type="button"
            title={expanded ? 'Exit fullscreen' : 'Fullscreen map'}
            aria-label={expanded ? 'Exit fullscreen' : 'Fullscreen map'}
            onClick={() => setExpanded((v) => !v)}
            style={ctrlBtnStyle}
          >
            {expanded ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Live Leaflet + OpenStreetMap Viewport */}
      <div className="ops-map-canvas">
        {/* Non-blocking status notices (Overpass / OSRM / Network) */}
        <div className="ops-map-overlay-status">
          {networkMode === 'OFFLINE' && (
            <div className="ops-map-overlay-chip" style={{ borderColor: '#FCA5A5', color: '#991B1B', background: '#FEF2F2' }}>
              <AlertTriangle size={13} aria-hidden="true" />
              <span>Network OFFLINE — displaying last known positions</span>
            </div>
          )}
          {geoConfigError && (
            <div className="ops-map-overlay-chip" style={{ borderColor: '#FCD34D', color: '#92400E', background: '#FFFBEB' }}>
              <AlertTriangle size={13} aria-hidden="true" />
              <span>Corridor GeoJSON notice: {geoConfigError}</span>
            </div>
          )}
          {osmHospitalsState.loading && (
            <div className="ops-map-overlay-chip">
              <span>Loading Overpass hospitals...</span>
            </div>
          )}
          {!osmHospitalsState.loading && osmHospitalsState.status === 'unavailable' && (
            <div className="ops-map-overlay-chip" style={{ borderColor: '#FCD34D', color: '#92400E', background: '#FFFBEB' }}>
              <AlertTriangle size={13} aria-hidden="true" />
              <span>Overpass hospitals unavailable — showing GoldenGrid monitored hospitals</span>
            </div>
          )}
          {routesState.loading && incident && (
            <div className="ops-map-overlay-chip">
              <span>Calculating OSRM road routes...</span>
            </div>
          )}
          {!routesState.loading && routesState.error && incident && (
            <div className="ops-map-overlay-chip" style={{ borderColor: '#FCD34D', color: '#92400E', background: '#FFFBEB' }}>
              <AlertTriangle size={13} aria-hidden="true" />
              <span>OSRM routing unavailable ({routesState.error})</span>
            </div>
          )}
        </div>

        <MapContainer
          center={DEFAULT_CENTER}
          zoom={12}
          zoomControl={false}
          attributionControl={true}
          scrollWheelZoom={true}
          style={{ width: '100%', height: '100%' }}
        >
          <TileLayer url={tileUrl} attribution={tileAttribution} />

          <MapController
            corridorBounds={corridorBounds}
            fitTrigger={fitTrigger}
            focusIncidentCoords={focusIncidentCoords}
            focusIncidentKey={focusIncidentKey}
            expanded={expanded}
            mapRef={mapRef}
          />

          {/* Overpass Feeder Roads */}
          {layers.junctions && osmInfraState.geojson?.features?.length > 0 && (
            <GeoJSON
              key="osm-infra-roads"
              data={osmInfraState.geojson}
              style={() => ({
                color: '#64748B',
                weight: 2,
                opacity: 0.45,
                dashArray: '4 4',
              })}
            />
          )}

          {/* Monitored NH-48 KM 35-58 Corridor Highlight */}
          {layers.corridor && corridorFeatures && (
            <>
              <GeoJSON
                key="nh48-corridor-casing"
                data={corridorFeatures}
                filter={(f) => f.geometry?.type === 'LineString'}
                style={() => ({ color: '#193640', weight: 8, opacity: 0.8 })}
              />
              <GeoJSON
                key="nh48-corridor-centerline"
                data={corridorFeatures}
                filter={(f) => f.geometry?.type === 'LineString'}
                style={() => ({ color: '#FACC15', weight: 2, opacity: 0.92, dashArray: '8 6' })}
              />
            </>
          )}

          {/* Corridor Chainage Markers (KM 35, 42, 46, 52, 58) */}
          {layers.corridor &&
            (corridorFeatures?.features || [])
              .filter((f) => f.geometry?.type === 'Point')
              .map((pt) => {
                const [lng, lat] = pt.geometry.coordinates;
                return (
                  <CircleMarker
                    key={pt.properties.id}
                    center={[lat, lng]}
                    radius={4}
                    pathOptions={{ color: '#193640', fillColor: '#FFFFFF', fillOpacity: 1, weight: 2 }}
                  >
                    <Popup>
                      <div className="ops-map-popup">
                        <div className="ops-map-popup-title">NH-48 · {pt.properties.label}</div>
                        <div>{pt.properties.place}</div>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}

          {/* OSRM Road-Based Emergency Routes (never straight-line connections) */}
          {layers.routes &&
            routesState.legs.map(({ spec, res }) => {
              if (!res || res.status !== 'ok' || !res.routes?.length) return null;
              return res.routes.map((rt) => {
                const positions = extractLatLngPositions(rt.geometry);
                if (!positions.length) return null;
                const isAlt = rt.is_alternative;
                const isGreenActive =
                  greenCount > 0 &&
                  (spec.id === 'amb-to-incident' || spec.id === 'amb-to-hospital' || spec.id === 'incident-to-hospital');
                return (
                  <Polyline
                    key={`${spec.id}-${rt.index}`}
                    positions={positions}
                    pathOptions={{
                      color: isAlt ? '#64748B' : isGreenActive ? '#16805D' : spec.color,
                      weight: isAlt ? 3.5 : isGreenActive ? 6 : 4.5,
                      opacity: isAlt ? 0.65 : 0.9,
                      dashArray: isAlt ? '6 6' : undefined,
                    }}
                  >
                    <Popup>
                      <div className="ops-map-popup">
                        <div className="ops-map-popup-title">
                          {spec.label} {isAlt ? '(Alternative Route)' : ''}
                        </div>
                        <div className="ops-map-popup-meta">
                          <div className="ops-map-popup-row">
                            <span>Origin</span>
                            <strong>{spec.originLabel}</strong>
                          </div>
                          <div className="ops-map-popup-row">
                            <span>Destination</span>
                            <strong>{spec.destLabel}</strong>
                          </div>
                          <div className="ops-map-popup-row">
                            <span>OSRM Distance</span>
                            <strong className="gg-mono">{rt.distance_km} km</strong>
                          </div>
                          <div className="ops-map-popup-row">
                            <span>Est. Travel Time</span>
                            <strong className="gg-mono">{rt.duration_min} min (OSRM baseline)</strong>
                          </div>
                        </div>
                        <div style={{ marginTop: 6, fontSize: '11px', color: '#647780' }}>
                          Baseline road-geometry estimate — not live traffic telemetry.
                        </div>
                      </div>
                    </Popup>
                  </Polyline>
                );
              });
            })}

          {/* Junctions & Traffic Coordination Clearance */}
          {(layers.junctions || layers.traffic) &&
            junctions.map((j) => {
              const jLat = j.location?.lat ?? j.lat;
              const jLng = j.location?.lng ?? j.lng;
              const jKm = j.location?.km_marker ?? j.km_marker;
              if (jLat == null || jLng == null) return null;
              const isGreen = j.state === 'GREEN_CORRIDOR';
              const isPending = ['PRE_ALERT', 'ACKNOWLEDGED'].includes(j.state);
              const color = isGreen ? '#16805D' : isPending ? '#D97706' : '#475569';
              const fill = isGreen ? '#22C55E' : isPending ? '#FBBF24' : '#FFFFFF';
              const clearanceLabel = isGreen
                ? 'Confirmed Green Corridor (Simulated)'
                : isPending
                ? 'Pending Priority Clearance (Simulated)'
                : 'Normal Signal Flow';
              return (
                <CircleMarker
                  key={j.id}
                  center={[jLat, jLng]}
                  radius={isGreen ? 8 : isPending ? 7 : 5}
                  pathOptions={{
                    color,
                    fillColor: fill,
                    fillOpacity: 0.95,
                    weight: 2.2,
                  }}
                >
                  <Popup>
                    <div className="ops-map-popup">
                      <div className="ops-map-popup-title">
                        {j.name} (KM {jKm})
                      </div>
                      <div className="ops-map-popup-meta">
                        <div className="ops-map-popup-row">
                          <span>Coordination State</span>
                          <strong className="gg-mono">{j.state}</strong>
                        </div>
                        <div className="ops-map-popup-row">
                          <span>Clearance Status</span>
                          <strong>{clearanceLabel}</strong>
                        </div>
                      </div>
                      <div style={{ marginTop: 6, fontSize: '11px', color: '#647780' }}>
                        Simulated coordination — not connected to live traffic signal hardware.
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

          {/* Monitored GoldenGrid Hospitals (Operational readiness strictly from GoldenGrid backend) */}
          {layers.hospitals &&
            facilities.map((fac) => {
              if (!fac?.location || fac.location.lat == null || fac.location.lng == null) return null;
              const caps = Object.values(fac.capabilities || {});
              const hasUnknown = caps.some((c) => c.status === 'UNKNOWN');
              const isVerified = !hasUnknown && caps.every((c) => c.status === 'READY' || c.status === 'LIMITED');
              const rank = rankings.find((r) => r.hospital_id === fac.id);
              const isTarget = Boolean(incident) && fac.id === recHospId;
              const tag = fac.id.replace('HOSP-', 'H');
              const shortName = fac.name.split('—')[0].trim();

              return (
                <Marker
                  key={fac.id}
                  position={[fac.location.lat, fac.location.lng]}
                  icon={makeHospitalIcon({
                    tag,
                    label: shortName,
                    isTarget,
                    isVerified,
                    isUnknownOsm: false,
                  })}
                >
                  <Popup>
                    <div className="ops-map-popup">
                      <div className="ops-map-popup-title">{fac.name}</div>
                      <div style={{ fontSize: '11.5px', color: '#647780' }}>
                        {fac.tier} · KM {fac.location.km_marker}
                      </div>
                      <div className="ops-map-popup-meta">
                        <div className="ops-map-popup-row">
                          <span>Verification</span>
                          <strong className="gg-mono" style={{ color: hasUnknown ? '#B45309' : '#16805D' }}>
                            {hasUnknown ? 'UNVERIFIED / EXPIRED' : 'VERIFIED'}
                          </strong>
                        </div>
                        <div className="ops-map-popup-row">
                          <span>Readiness</span>
                          <strong className="gg-mono">
                            {hasUnknown ? 'UNKNOWN (Heartbeat expired)' : 'READY'}
                          </strong>
                        </div>
                        <div className="ops-map-popup-row">
                          <span>Patient Acceptance</span>
                          <strong className="gg-mono">
                            {incident?.selected_hospital_id === fac.id
                              ? incident.hospital_acceptance
                              : hasUnknown
                              ? 'UNKNOWN'
                              : 'ELIGIBLE'}
                          </strong>
                        </div>
                        {rank && (
                          <>
                            <div className="ops-map-popup-row">
                              <span>Distance / Travel</span>
                              <strong className="gg-mono">
                                {rank.distance_km} km · {rank.travel_time_min}m
                              </strong>
                            </div>
                          </>
                        )}
                        {primaryHospRoute && isTarget && (
                          <div className="ops-map-popup-row">
                            <span>OSRM Route</span>
                            <strong className="gg-mono">
                              {primaryHospRoute.distance_km} km · {primaryHospRoute.duration_min}m (est.)
                            </strong>
                          </div>
                        )}
                      </div>
                      <div style={{ marginTop: 6, fontSize: '11px' }}>
                        <strong>Capabilities (GoldenGrid):</strong>
                        <div style={{ display: 'grid', gap: 2, marginTop: 3 }}>
                          {caps.map((c) => (
                            <div key={c.key} style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span>{c.name}</span>
                              <span className="gg-mono">{c.status}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

          {/* Overpass API Real OSM Hospitals (Strictly UNKNOWN readiness — never infer clinical capacity) */}
          {layers.hospitals &&
            unverifiedOsmHospitals.map((oh) => {
              const distFromInc = incident?.location
                ? haversineKm(incident.location.lat, incident.location.lng, oh.lat, oh.lng).toFixed(1)
                : null;
              return (
                <Marker
                  key={oh.osm_id}
                  position={[oh.lat, oh.lng]}
                  icon={makeHospitalIcon({
                    tag: 'OSM',
                    label: oh.name,
                    isTarget: false,
                    isVerified: false,
                    isUnknownOsm: true,
                  })}
                >
                  <Popup>
                    <div className="ops-map-popup">
                      <div className="ops-map-popup-title">{oh.name}</div>
                      <div style={{ fontSize: '11px', color: '#647780' }}>
                        OpenStreetMap / Overpass API Node ({oh.osm_id})
                      </div>
                      <div className="ops-map-popup-meta">
                        <div className="ops-map-popup-row">
                          <span>Verification Status</span>
                          <strong className="gg-mono" style={{ color: '#B45309' }}>UNVERIFIED</strong>
                        </div>
                        <div className="ops-map-popup-row">
                          <span>Emergency Readiness</span>
                          <strong className="gg-mono">UNKNOWN</strong>
                        </div>
                        <div className="ops-map-popup-row">
                          <span>Medical Capabilities</span>
                          <strong className="gg-mono">UNKNOWN</strong>
                        </div>
                        <div className="ops-map-popup-row">
                          <span>Patient Acceptance</span>
                          <strong className="gg-mono">UNKNOWN</strong>
                        </div>
                        {distFromInc && (
                          <div className="ops-map-popup-row">
                            <span>Straight Distance</span>
                            <strong className="gg-mono">{distFromInc} km</strong>
                          </div>
                        )}
                      </div>
                      <div style={{ marginTop: 6, fontSize: '11px', color: '#647780' }}>
                        Geographical location from OpenStreetMap only. Clinical capacity and beds are never inferred from OSM data.
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

          {/* Active Incident Marker */}
          {layers.incidents && incident?.location && (
            <Marker
              position={[incident.location.lat, incident.location.lng]}
              icon={makeIncidentIcon(incident.code, incident.confidence_score)}
              eventHandlers={{
                click: () => {
                  onSelectIncident?.(incident);
                },
              }}
            >
              <Popup>
                <div className="ops-map-popup">
                  <div className="ops-map-popup-title">
                    {incident.code} — {incident.title}
                  </div>
                  <div className="ops-map-popup-meta">
                    <div className="ops-map-popup-row">
                      <span>Location</span>
                      <strong>
                        {incident.location.label} (KM {incident.location.km_marker})
                      </strong>
                    </div>
                    <div className="ops-map-popup-row">
                      <span>Severity / Impact</span>
                      <strong className="gg-mono">
                        {incident.severity_signals?.deceleration_g || 0}G · {incident.confidence_score}% conf
                      </strong>
                    </div>
                    <div className="ops-map-popup-row">
                      <span>Status</span>
                      <strong className="gg-mono">{incident.status}</strong>
                    </div>
                    <div className="ops-map-popup-row">
                      <span>Elapsed Time</span>
                      <strong className="gg-mono">{formatElapsed(incident)}</strong>
                    </div>
                    <div className="ops-map-popup-row">
                      <span>Assigned Unit</span>
                      <strong className="gg-mono">{activeAmb ? activeAmb.callsign : 'Unassigned'}</strong>
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Ambulances & First Responders */}
          {resources.map((res) => {
            if (!res?.location || res.location.lat == null || res.location.lng == null) return null;
            const isResp = res.resource_type === 'COMMUNITY_RESPONDER';
            if (isResp && !layers.responders) return null;
            if (!isResp && !layers.ambulances) return null;
            const isSelected = res.id === selectedVehicleId;
            return (
              <Marker
                key={res.id}
                position={[res.location.lat, res.location.lng]}
                icon={makeUnitIcon(res, isSelected)}
                eventHandlers={{
                  click: () => {
                    setSelectedVehicleId(res.id);
                  },
                }}
              >
                <Popup>
                  <div className="ops-map-popup">
                    <div className="ops-map-popup-title">
                      {res.callsign} ({res.id})
                    </div>
                    <div className="ops-map-popup-meta">
                      <div className="ops-map-popup-row">
                        <span>Unit Type</span>
                        <strong className="gg-mono">{res.resource_type}</strong>
                      </div>
                      <div className="ops-map-popup-row">
                        <span>Availability</span>
                        <strong className="gg-mono">{res.status}</strong>
                      </div>
                      <div className="ops-map-popup-row">
                        <span>Assignment</span>
                        <strong className="gg-mono">{getAssignmentLabel(res)}</strong>
                      </div>
                      <div className="ops-map-popup-row">
                        <span>Location</span>
                        <strong className="gg-mono">
                          KM {res.location.km_marker} ({res.location.lat.toFixed(4)}, {res.location.lng.toFixed(4)})
                        </strong>
                      </div>
                      <div className="ops-map-popup-row">
                        <span>Destination</span>
                        <strong>{getDestinationLabel(res)}</strong>
                      </div>
                      <div className="ops-map-popup-row">
                        <span>ETA</span>
                        <strong className="gg-mono">{getEtaLabel(res)}</strong>
                      </div>
                      <div className="ops-map-popup-row">
                        <span>Last Update</span>
                        <strong className="gg-mono">{formatClock(res.last_updated, simNowMs)}</strong>
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Selected Unit Detail Bar */}
      {selectedVehicle && (
        <div
          role="region"
          aria-label={`Selected unit ${selectedVehicle.callsign}`}
          style={{
            padding: '10px 16px',
            borderTop: '1px solid var(--ops-divider)',
            background: 'var(--ops-surface-alt)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
            fontSize: '12.5px',
          }}
        >
          <div style={{ display: 'grid', gap: 3 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong className="gg-mono">{selectedVehicle.callsign}</strong>
              <span className="gg-mono" style={{ fontSize: '11.5px', color: 'var(--ops-text-secondary)' }}>
                {selectedVehicle.resource_type}
              </span>
              <span
                className="gg-mono"
                style={{
                  fontSize: '11.5px',
                  fontWeight: 600,
                  color: selectedVehicle.status === 'AVAILABLE' ? 'var(--ops-confirmed)' : 'var(--ops-warning)',
                }}
              >
                {selectedVehicle.status}
              </span>
              <span className="gg-mono" style={{ fontSize: '11.5px', color: 'var(--ops-text-secondary)' }}>
                KM {selectedVehicle.location.km_marker} · {getEtaLabel(selectedVehicle)}
              </span>
            </div>
            <div style={{ color: 'var(--ops-text-secondary)' }}>
              Assignment: <strong>{getAssignmentLabel(selectedVehicle)}</strong> · Dest:{' '}
              <strong>{getDestinationLabel(selectedVehicle)}</strong> · Updated:{' '}
              <span className="gg-mono">{formatClock(selectedVehicle.last_updated, simNowMs)}</span>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close vehicle details"
            onClick={() => setSelectedVehicleId(null)}
            style={{ background: 'none', border: 'none', padding: 2, cursor: 'pointer', color: 'var(--ops-text-secondary)' }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Compact Legend & Synthetic/OSRM Disclaimer */}
      <div
        style={{
          padding: '10px 16px',
          borderTop: '1px solid var(--ops-divider)',
          background: 'var(--ops-surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          fontSize: '12px',
          color: 'var(--ops-text-secondary)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <span style={legendItemStyle}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#DC2626', display: 'inline-block' }} />
            Incident
          </span>
          <span style={legendItemStyle}>
            <span style={{ width: 12, height: 8, borderRadius: 2, border: '1.5px solid #16805D', background: '#DDF3E6', display: 'inline-block' }} />
            Ambulance
          </span>
          <span style={legendItemStyle}>
            <span style={{ width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderBottom: '9px solid #F59E0B', display: 'inline-block' }} />
            Responder
          </span>
          <span style={legendItemStyle}>
            <span style={{ width: 13, height: 12, borderRadius: 3, border: '1.5px solid #16805D', background: '#FFFFFF', display: 'inline-grid', placeItems: 'center', fontSize: '9px', fontWeight: 700, lineHeight: 1, color: '#DC2626' }}>
              +
            </span>
            Hospital (Verified / OSM Unknown)
          </span>
          <span style={legendItemStyle}>
            <span style={{ width: 14, height: 2.5, background: '#16805D', borderRadius: 2, display: 'inline-block' }} />
            OSRM Road Route
          </span>
          <span style={legendItemStyle}>
            <span style={{ width: 14, height: 2.5, background: '#193640', borderRadius: 2, display: 'inline-block' }} />
            NH-48 Corridor
          </span>
        </div>
        <span style={{ fontSize: '11px', color: 'var(--ops-text-muted)' }}>
          Real OSM roads &amp; OSRM baseline estimates · Simulated telemetry &amp; traffic signals · Synthetic Prototype
        </span>
      </div>
    </div>
  );
}

const ctrlBtnStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 5,
  padding: '6px 8px',
  borderRadius: 6,
  border: '1px solid var(--ops-divider)',
  background: 'var(--ops-surface)',
  color: 'var(--ops-text-primary)',
  fontSize: '12.5px',
  fontWeight: 500,
  cursor: 'pointer',
};

const legendItemStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
};
