import React, { useEffect, useState } from 'react';
import { Wifi, WifiLow, WifiOff, RefreshCw, CheckCircle2, Clock, Play, Pause, RotateCcw, Navigation } from 'lucide-react';
import { Reveal } from '../components/motion/Reveal';

const CORRIDOR_JUNCTIONS = [
  { id: 'J1', name: 'J1 Toll', x: 76 },
  { id: 'J2', name: 'J2 Market', x: 164 },
  { id: 'J3', name: 'J3 Flyover', x: 252 },
  { id: 'J4', name: 'J4 Ring Rd', x: 340 },
  { id: 'J5', name: 'J5 Hosp Gate', x: 428 },
];

export function Chapter03Move() {
  const [netMode, setNetMode] = useState('online');
  const [queueState, setQueueState] = useState('SYNCHRONISED');
  const [queuedPackets, setQueuedPackets] = useState([]);

  const [ambPos, setAmbPos] = useState(32);
  const [corridorPlay, setCorridorPlay] = useState(true);

  useEffect(() => {
    if (!corridorPlay) return;
    const id = setInterval(() => {
      setAmbPos((x) => (x >= 462 ? 28 : x + 3));
    }, 130);
    return () => clearInterval(id);
  }, [corridorPlay]);

  const switchNet = (mode) => {
    setNetMode(mode);
    if (mode === 'offline') {
      setQueueState('QUEUED LOCALLY (UNACKNOWLEDGED)');
      setQueuedPackets([
        { id: 'PKT-901', tag: 'TRG', bytes: 89, status: 'QUEUED' },
        { id: 'PKT-902', tag: 'MOV', bytes: 89, status: 'QUEUED' },
      ]);
    } else if (mode === 'weak') {
      setQueueState('SIMULATED SMS FALLBACK (89 B)');
      setQueuedPackets([{ id: 'PKT-903', tag: 'SMS', bytes: 89, status: 'ACKNOWLEDGED (SIM)' }]);
    } else {
      setQueueState('RETRY -> ACKNOWLEDGED -> SYNCHRONISED');
      setQueuedPackets((prev) =>
        prev.length
          ? prev.map((p) => ({ ...p, status: 'SYNCHRONISED' }))
          : [{ id: 'PKT-904', tag: '4G', bytes: 4280, status: 'SYNCHRONISED' }]
      );
    }
  };

  return (
    <section id="chapter-03" className="gg-section">
      <div className="gg-container" style={{ display: 'grid', gap: 'var(--space-10)' }}>
        <Reveal>
          <div style={{ borderBottom: '2px solid var(--color-deep-ocean)', paddingBottom: 14 }}>
            <div className="gg-mono" style={{ fontSize: '0.78rem', color: 'var(--color-rescue-teal-dark)', fontWeight: 700 }}>
              CHAPTER 03
            </div>
            <h2 className="gg-h2" style={{ margin: '4px 0 0' }}>
              Move without disconnection.
            </h2>
          </div>
        </Reveal>

        {/* Feature 07 — Cinematic Rural Rescue Mesh */}
        <div id="feat-mesh" style={{ scrollMarginTop: 92 }}>
          <div className="gg-panel" style={{ overflow: 'hidden', borderRadius: 18, border: '1px solid var(--border-strong)' }}>
            <div style={{ position: 'relative', minHeight: 300 }}>
              <img
                src="/static/images/rural-connectivity.webp"
                alt="Aerial view of an Indian rural two-lane highway stretching through agricultural fields"
                loading="lazy"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(90deg, rgba(27,51,60,0.88) 0%, rgba(27,51,60,0.62) 55%, rgba(27,51,60,0.28) 100%)',
                }}
              />

              <div style={{ position: 'relative', zIndex: 2, padding: 'clamp(24px, 4vw, 44px)', color: '#FFFFFF', maxWidth: 680 }}>
                <span className="gg-tag gg-tag--gold" style={{ marginBottom: 12 }}>
                  07 · RURAL RESCUE MESH
                </span>
                <h3 className="gg-h3" style={{ color: '#FFFFFF', fontSize: 'clamp(1.6rem, 3vw, 2.4rem)' }}>
                  Emergency coordination shouldn&apos;t end where connectivity does.
                </h3>
                <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)', fontSize: '1.02rem' }}>
                  Switch network conditions below to inspect store-and-forward queueing and compact
                  simulated fallback packets. Queued events never show as delivered before acknowledgement.
                </p>
              </div>
            </div>

            <div style={{ padding: 'clamp(20px, 3vw, 30px)', background: '#FFFFFF' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className={`gg-btn gg-btn--sm ${netMode === 'online' ? 'gg-btn--primary' : 'gg-btn--secondary'}`} onClick={() => switchNet('online')}>
                    <Wifi size={14} /> Online (4G)
                  </button>
                  <button type="button" className={`gg-btn gg-btn--sm ${netMode === 'weak' ? 'gg-btn--gold' : 'gg-btn--secondary'}`} onClick={() => switchNet('weak')}>
                    <WifiLow size={14} /> Weak Connection
                  </button>
                  <button type="button" className={`gg-btn gg-btn--sm ${netMode === 'offline' ? 'gg-btn--coral' : 'gg-btn--secondary'}`} onClick={() => switchNet('offline')}>
                    <WifiOff size={14} /> Offline (Queue Locally)
                  </button>
                </div>

                <span className={`gg-tag ${netMode === 'online' ? 'gg-tag--teal' : netMode === 'weak' ? 'gg-tag--amber' : 'gg-tag--coral'}`}>
                  {netMode === 'online' ? <CheckCircle2 size={13} /> : netMode === 'weak' ? <RefreshCw size={13} /> : <Clock size={13} />}
                  {queueState}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
                {queuedPackets.map((p) => (
                  <div key={p.id} style={{ padding: 12, borderRadius: 10, background: 'var(--surface-ivory)', border: '1px solid var(--border-neutral)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span className="gg-mono" style={{ fontSize: '0.78rem', fontWeight: 700 }}>{p.id} · {p.bytes} B</span>
                      <span className={`gg-tag ${p.status === 'QUEUED' ? 'gg-tag--coral' : 'gg-tag--teal'}`}>{p.status}</span>
                    </div>
                    <code className="gg-mono" style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                      GG1|GG-2041|{p.tag}|C96|V2UB|ALS-104|HOSP-2
                    </code>
                  </div>
                ))}
                {queuedPackets.length === 0 && (
                  <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-pale-teal)', border: '1px solid #BFD8D1' }}>
                    <span className="gg-mono" style={{ fontSize: '0.82rem', color: 'var(--color-rescue-teal-dark)', fontWeight: 600 }}>
                      4,280 B JSON telemetry stream active · Zero pending retries.
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Feature 08 — Moving Green Corridor (Realistic Aerial Asphalt Intersections) */}
        <div id="feat-corridor" style={{ scrollMarginTop: 92 }}>
          <div className="gg-grid-12" style={{ alignItems: 'center' }}>
            <div className="gg-col-5">
              <span className="gg-tag gg-tag--teal" style={{ marginBottom: 10 }}>
                <Navigation size={13} /> 08 · MOVING GREEN CORRIDOR
              </span>
              <h3 className="gg-h3">Clear the path ahead, not the entire city.</h3>
              <p className="gg-body" style={{ marginBottom: 16 }}>
                Requests priority only for intersections immediately ahead of the moving ambulance
                and releases them behind it. Cross-street cars hold cleanly while upcoming signals turn green.
              </p>

              <div className="gg-photo-frame" style={{ aspectRatio: '16 / 9', marginBottom: 16 }}>
                <img
                  src="/static/images/green-corridor.webp"
                  alt="Aerial view of a structured multi-lane road intersection with zebra crosswalks and traffic"
                  loading="lazy"
                />
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <button type="button" className="gg-btn gg-btn--primary gg-btn--sm" onClick={() => setCorridorPlay((p) => !p)}>
                  {corridorPlay ? <Pause size={14} /> : <Play size={14} />}
                  {corridorPlay ? 'Pause' : 'Play'}
                </button>
                <button type="button" className="gg-btn gg-btn--secondary gg-btn--sm" onClick={() => setAmbPos(28)}>
                  <RotateCcw size={14} /> Replay
                </button>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Simulated traffic coordination only.
                </span>
              </div>
            </div>

            <div className="gg-col-7">
              <div className="gg-panel" style={{ padding: 18, background: '#E2EBE6' }}>
                <svg
                  viewBox="0 0 500 230"
                  role="img"
                  aria-label="Realistic top-down multi-lane arterial road with five intersections, crosswalks, waiting traffic and moving ambulance"
                  style={{
                    width: '100%',
                    height: 'auto',
                    background: '#D5E2DB',
                    borderRadius: 12,
                    border: '1px solid var(--border-strong)',
                    display: 'block',
                  }}
                >
                  {/* Grassy Urban Median & Block Corners */}
                  <rect x="0" y="0" width="500" height="230" fill="#D5E2DB" />

                  {/* 5 Cross-Street Asphalt Roads */}
                  {CORRIDOR_JUNCTIONS.map((j) => (
                    <g key={`road-${j.id}`}>
                      <rect x={j.x - 18} y="0" width="36" height="230" fill="#8A9B96" />
                      <rect x={j.x - 15} y="0" width="30" height="230" fill="#334349" />
                      <line x1={j.x} y1="0" x2={j.x} y2="230" stroke="#E3B65B" strokeWidth="1.5" strokeDasharray="6 6" />
                    </g>
                  ))}

                  {/* Main Divided 4-Lane Arterial Highway */}
                  <rect x="0" y="82" width="500" height="66" fill="#8A9B96" />
                  <rect x="0" y="87" width="500" height="56" fill="#2F3F45" />
                  {/* Solid edge lines */}
                  <line x1="0" y1="89" x2="500" y2="89" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.7" />
                  <line x1="0" y1="141" x2="500" y2="141" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.7" />
                  {/* Raised highway median */}
                  <rect x="0" y="113" width="500" height="4" fill="#B8C8C3" />
                  {/* Dashed lane dividers */}
                  <line x1="0" y1="101" x2="500" y2="101" stroke="#FFFFFF" strokeWidth="1.1" strokeDasharray="10 8" opacity="0.75" />
                  <line x1="0" y1="129" x2="500" y2="129" stroke="#FFFFFF" strokeWidth="1.1" strokeDasharray="10 8" opacity="0.75" />

                  {/* Active Green Corridor Priority Band on Outbound Lanes */}
                  <rect
                    x={Math.max(12, ambPos)}
                    y="87"
                    width={Math.min(115, 488 - ambPos)}
                    height="26"
                    fill="#39998E"
                    opacity="0.38"
                  />

                  {/* Zebra Crosswalks, Signal Gantries & Restrained Cross-Traffic */}
                  {CORRIDOR_JUNCTIONS.map((j) => {
                    const d = j.x - ambPos;
                    const state = d >= -14 && d <= 94 ? 'APPROVED' : d > 94 && d <= 165 ? 'REQUESTED' : d < -14 ? 'RELEASED' : 'NORMAL';
                    const sigColor = state === 'APPROVED' ? '#39998E' : state === 'REQUESTED' ? '#FFDC7C' : '#DA674A';

                    return (
                      <g key={j.id}>
                        {/* Zebra Crosswalks */}
                        {[-12, -4, 4, 12].map((dx) => (
                          <rect key={dx} x={j.x + dx - 1.5} y="76" width="3" height="8" fill="#FFFFFF" opacity="0.85" />
                        ))}
                        {[-12, -4, 4, 12].map((dx) => (
                          <rect key={`b-${dx}`} x={j.x + dx - 1.5} y="146" width="3" height="8" fill="#FFFFFF" opacity="0.85" />
                        ))}

                        {/* Traffic Signal Mast */}
                        <rect x={j.x + 17} y="66" width="9" height="18" rx="3" fill="#1B333C" />
                        <circle cx={j.x + 21.5} cy="75" r="3.4" fill={sigColor} />

                        {/* Waiting Cross-Street Cars (Held during GREEN_CORRIDOR) */}
                        <rect x={j.x - 11} y="42" width="9" height="16" rx="2" fill="#FFFFFF" stroke="#2B4D59" strokeWidth="1" />
                        <rect x={j.x + 2} y="168" width="9" height="16" rx="2" fill="#FFDC7C" stroke="#2B4D59" strokeWidth="1" />

                        {/* State Pill Above Junction */}
                        <rect x={j.x - 28} y="10" width="56" height="18" rx="4" fill={state === 'APPROVED' ? '#226B62' : '#FFFFFF'} stroke={state === 'APPROVED' ? '#226B62' : '#B8C8C3'} />
                        <text
                          x={j.x}
                          y="22"
                          textAnchor="middle"
                          fontSize="8"
                          fontFamily="IBM Plex Mono"
                          fontWeight="700"
                          fill={state === 'APPROVED' ? '#FFDC7C' : state === 'REQUESTED' ? '#855D00' : '#2B4D59'}
                        >
                          {j.id} {state === 'APPROVED' ? 'GREEN' : state === 'REQUESTED' ? 'REQ' : state === 'RELEASED' ? 'REL' : 'NORM'}
                        </text>

                        <text x={j.x} y="216" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#2B4D59">
                          {j.name.split(' ')[1]}
                        </text>
                      </g>
                    );
                  })}

                  {/* Moving Detailed Top-Down Ambulance */}
                  <g transform={`translate(${ambPos}, 100)`}>
                    {/* Headlight cone */}
                    <polygon points="16,-6 44,-14 44,14 16,6" fill="#FFDC7C" opacity="0.32" />
                    <rect x="-17" y="-9" width="34" height="18" rx="4" fill="#FFFFFF" stroke="#2B4D59" strokeWidth="1.8" />
                    <rect x="-15" y="-7" width="12" height="14" rx="2" fill="#FFAA67" />
                    <rect x="8" y="-6" width="6" height="12" rx="1.5" fill="#2B4D59" />
                    <circle cx="1" cy="-4" r="2.2" fill="#DA674A" />
                    <circle cx="1" cy="4" r="2.2" fill="#39998E" />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
