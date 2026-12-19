import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Clock, ShieldCheck } from 'lucide-react';
import { usePrefersReducedMotion } from '../components/motion/ReducedMotion';

const SCENES = [
  {
    id: 0,
    timeWindow: '0–3s',
    code: 'SCENE 01',
    title: 'The first signal',
    subtitle: 'NH-48 aerial corridor · Synthetic crash signal GG-2041 detected at curve',
    badge: 'DETECTED · KM 40.5',
    badgeTone: 'coral',
    simClock: '00:12',
    photo: '/static/images/rural-connectivity.webp',
    photoAlt: 'Aerial drone view of an Indian two-lane rural national highway curving through green fields',
  },
  {
    id: 1,
    timeWindow: '3–6s',
    code: 'SCENE 02',
    title: 'Signal convergence',
    subtitle: 'Vehicle eCall, Phone CrashSense & Bystander reports merge -> 96% verified',
    badge: 'VERIFIED · 3 SOURCES',
    badgeTone: 'teal',
    simClock: '00:28',
    photo: '/static/images/rural-highway.webp',
    photoAlt: 'Sunlit two-lane Indian rural highway where crash signals originate',
  },
  {
    id: 2,
    timeWindow: '6–9s',
    code: 'SCENE 03',
    title: 'Dispatch & ALS routing',
    subtitle: '112 Dispatcher confirms ALS-104 + RESP-07 along NH-48 highway corridor',
    badge: 'DISPATCHED · ALS-104',
    badgeTone: 'gold',
    simClock: '01:04',
    photo: '/static/images/hero-highway.webp',
    photoAlt: 'Indian ambulance responding at speed along a sunlit national highway',
  },
  {
    id: 3,
    timeWindow: '9–12s',
    code: 'SCENE 04',
    title: 'Hospital intelligence',
    subtitle: 'Hospital A (8m) lacks Neurosurgery; Hospital B (17m total care) selected',
    badge: 'HOSP B · CAPABLE MATCH',
    badgeTone: 'teal',
    simClock: '01:22',
    photo: '/static/images/command-centre.webp',
    photoAlt: 'Emergency 112 control centre dispatchers reviewing live GIS wall map',
  },
  {
    id: 4,
    timeWindow: '12–15s',
    code: 'SCENE 05',
    title: 'Moving Green Corridor',
    subtitle: 'Upcoming junctions J2 & J3 prioritised ahead; J1 released behind',
    badge: 'CORRIDOR · SIMULATED',
    badgeTone: 'teal',
    simClock: '08:40',
    photo: '/static/images/green-corridor.webp',
    photoAlt: 'Aerial view of a multi-lane city road intersection with zebra crosswalks and traffic',
  },
  {
    id: 5,
    timeWindow: '15–18s',
    code: 'SCENE 06',
    title: 'Appropriate care',
    subtitle: 'Trauma Bay 2 cleared & digital handover acknowledged before arrival',
    badge: 'HANDOVER ACKNOWLEDGED',
    badgeTone: 'teal',
    simClock: '15:40',
    photo: '/static/images/trauma-capability.webp',
    photoAlt: 'Indian hospital emergency and trauma care team preparing bay before arrival',
  },
];

const DURATION_MS = 18000;

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function HeroAnimation() {
  const containerRef = useRef(null);
  const reduced = usePrefersReducedMotion();
  const [elapsedMs, setElapsedMs] = useState(reduced ? 7200 : 0);
  const [playing, setPlaying] = useState(!reduced);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (reduced || !playing || !inView) return;
    let rafId;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.max(0, Math.min(250, now - last));
      last = now;
      setElapsedMs((prev) => (((prev + dt) % DURATION_MS) + DURATION_MS) % DURATION_MS);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, inView, reduced]);

  const progress = Math.max(0, Math.min(1, elapsedMs / DURATION_MS));
  const sceneIdx = Math.max(0, Math.min(SCENES.length - 1, Math.floor(progress * SCENES.length)));
  const scene = SCENES[sceneIdx] || SCENES[0];

  // Synchronized route + ambulance position along realistic highway mini-HUD
  const routeDraw = Math.max(0, Math.min(1, (progress - 0.28) / 0.28));
  const ambRaw = Math.max(0, Math.min(1, (progress - 0.33) / 0.52));
  const ambT = easeInOutCubic(ambRaw);
  const ambX = 48 + ambT * 392;
  const ambY = 98 - Math.sin(ambT * Math.PI) * 18 - ambT * 42;

  const camScale = reduced ? 1.0 : 1.02 + Math.sin(progress * Math.PI * 2) * 0.025;
  const camPanX = reduced ? 0 : (progress - 0.5) * -12;

  return (
    <div
      ref={containerRef}
      className="gg-panel"
      style={{
        overflow: 'hidden',
        borderRadius: 18,
        border: '1px solid var(--border-strong)',
        background: '#FFFFFF',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      {/* Top Cinema Telemetry Header */}
      <div
        style={{
          padding: '12px 18px',
          background: 'var(--surface-ivory)',
          borderBottom: '1px solid var(--border-neutral)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className={`gg-tag gg-tag--${scene.badgeTone}`}>{scene.badge}</span>
          <span className="gg-mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            {scene.code} · {scene.timeWindow}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            className="gg-mono"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 10px',
              borderRadius: 6,
              background: 'var(--color-golden-hour)',
              color: 'var(--color-deep-ocean)',
              fontWeight: 700,
              fontSize: '0.82rem',
            }}
          >
            <Clock size={13} aria-hidden="true" />
            T+{scene.simClock} (SIM)
          </span>

          <button
            type="button"
            className="gg-btn gg-btn--secondary gg-btn--sm"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause 18-second hero simulation' : 'Play 18-second hero simulation'}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>

          <button
            type="button"
            className="gg-btn gg-btn--secondary gg-btn--sm"
            onClick={() => {
              setElapsedMs(0);
              setPlaying(true);
            }}
            aria-label="Replay 18-second hero simulation"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Main Real-World Documentary Cinema Stage (Vivid Photos + Grounded Tactical Road HUD) */}
      <div style={{ position: 'relative', aspectRatio: '16 / 10', overflow: 'hidden', background: '#1B333C' }}>
        {SCENES.map((s, idx) => (
          <img
            key={s.code}
            src={s.photo}
            alt={s.photoAlt}
            loading={idx === 0 || idx === 2 ? 'eager' : 'lazy'}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: idx === sceneIdx ? 1 : 0,
              transform: `scale(${camScale}) translate3d(${camPanX}px, 0, 0)`,
              transition: 'opacity 650ms cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          />
        ))}

        {/* Subtle Bottom Gradient Scrim Only — Keeps Top 70% of Real Photography Vivid & Unwashed */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(27,51,60,0.08) 0%, rgba(27,51,60,0.14) 50%, rgba(27,51,60,0.86) 100%)',
          }}
        />

        {/* Scene-Specific Contextual Overlay Pills on Photo */}
        <div
          style={{
            position: 'absolute',
            top: 14,
            left: 14,
            right: 14,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 10,
            flexWrap: 'wrap',
            zIndex: 3,
          }}
        >
          <div
            className="gg-mono"
            style={{
              padding: '6px 11px',
              borderRadius: 8,
              background: 'rgba(255, 255, 255, 0.94)',
              color: 'var(--color-deep-ocean)',
              fontSize: '0.75rem',
              fontWeight: 700,
              boxShadow: 'var(--shadow-xs)',
              border: '1px solid rgba(43,77,89,0.14)',
            }}
          >
            NH-48 CORRIDOR · GG-2041 · {sceneIdx >= 1 ? '96% VERIFIED' : 'SIGNAL DETECTED'}
          </div>

          {sceneIdx === 3 && (
            <div
              className="gg-mono"
              style={{
                padding: '6px 11px',
                borderRadius: 8,
                background: '#226B62',
                color: '#FFDC7C',
                fontSize: '0.75rem',
                fontWeight: 700,
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              Hosp A (No Neuro) Bypassed → Hosp B Selected (17m)
            </div>
          )}

          {sceneIdx === 4 && (
            <div
              className="gg-mono"
              style={{
                padding: '6px 11px',
                borderRadius: 8,
                background: '#FFDC7C',
                color: '#2B4D59',
                fontSize: '0.75rem',
                fontWeight: 700,
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              CORRIDOR: J1 RELEASED · J2 GREEN · J3 REQ (SIM)
            </div>
          )}
        </div>

        {/* Bottom Realistic Asphalt Road Corridor Strip Overlay */}
        <div
          style={{
            position: 'absolute',
            left: 14,
            right: 14,
            bottom: 14,
            zIndex: 3,
            background: 'rgba(255, 255, 255, 0.95)',
            borderRadius: 12,
            padding: '10px 14px',
            border: '1px solid rgba(43,77,89,0.16)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <svg
            viewBox="0 0 500 128"
            role="img"
            aria-label="Live NH-48 asphalt corridor strip showing crash site, moving ambulance, junctions and Hospital B"
            style={{ width: '100%', height: 'auto', display: 'block' }}
          >
            {/* Terrain base */}
            <rect x="0" y="0" width="500" height="128" rx="8" fill="#EAF3F0" />

            {/* Realistic Multi-Layer Divided Asphalt Highway */}
            <path d="M 16 104 Q 160 88 280 68 T 484 36" fill="none" stroke="#B8C8C3" strokeWidth="26" strokeLinecap="round" />
            <path d="M 16 104 Q 160 88 280 68 T 484 36" fill="none" stroke="#334349" strokeWidth="20" strokeLinecap="round" />
            <path d="M 16 104 Q 160 88 280 68 T 484 36" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.65" strokeDasharray="8 7" />

            {/* Spur to Incompatible Hospital A */}
            <path d="M 140 89 Q 190 104 242 108" fill="none" stroke="#4D6269" strokeWidth="8" strokeLinecap="round" />
            <path d="M 140 89 Q 190 104 242 108" fill="none" stroke="#DA674A" strokeWidth="2" strokeDasharray="4 4" />
            <rect x="236" y="96" width="22" height="22" rx="5" fill="#FFFFFF" stroke="#DA674A" strokeWidth="2" />
            <text x="247" y="111" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#A53B20">A</text>
            <text x="266" y="111" fontSize="9" fontFamily="IBM Plex Mono" fontWeight="600" fill="#A53B20">
              8m · No Neuro
            </text>

            {/* Active Rescue Teal Guidance Line Along Highway */}
            <path
              d="M 48 98 Q 170 84 280 68 T 444 42"
              fill="none"
              stroke="#39998E"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray="430"
              strokeDashoffset={430 - routeDraw * 430}
            />

            {/* Scene 02: Converging Signal Sources */}
            {sceneIdx >= 1 && (
              <g opacity={sceneIdx <= 2 ? 1 : 0.4}>
                {[
                  [22, 48, 'eCall'],
                  [78, 36, 'Phone'],
                  [96, 118, 'Bystander'],
                ].map(([sx, sy, lbl]) => (
                  <g key={lbl}>
                    <line x1={sx} y1={sy} x2="48" y2="98" stroke="#39998E" strokeWidth="1.6" strokeDasharray="3 3" />
                    <circle cx={sx} cy={sy} r="4.5" fill="#FFDC7C" stroke="#2B4D59" strokeWidth="1.4" />
                    <text x={sx + 8} y={sy + 3} fontSize="8.5" fontFamily="IBM Plex Mono" fontWeight="600" fill="#2B4D59">{lbl}</text>
                  </g>
                ))}
              </g>
            )}

            {/* Crash Marker */}
            <circle cx="48" cy="98" r="14" fill="#DA674A" className="gg-pulse-ring" />
            <circle cx="48" cy="98" r="6.5" fill="#DA674A" stroke="#FFFFFF" strokeWidth="2" />
            <text x="48" y="80" textAnchor="middle" fontSize="8.5" fontFamily="IBM Plex Mono" fontWeight="700" fill="#A53B20">
              KM 40.5
            </text>

            {/* Traffic Junctions J1, J2, J3 */}
            {[
              { id: 'J1', x: 196, y: 78 },
              { id: 'J2', x: 288, y: 65 },
              { id: 'J3', x: 374, y: 51 },
            ].map((j) => {
              const delta = j.x - ambX;
              const isGreen = sceneIdx >= 4 && delta >= -12 && delta <= 88;
              const isRel = sceneIdx >= 4 && delta < -12;
              return (
                <g key={j.id}>
                  <circle
                    cx={j.x}
                    cy={j.y}
                    r="8"
                    fill={isGreen ? '#226B62' : isRel ? '#EAF3F0' : '#FFFFFF'}
                    stroke={isGreen ? '#226B62' : '#2B4D59'}
                    strokeWidth="2"
                  />
                  <text x={j.x} y={j.y + 3} textAnchor="middle" fontSize="7.5" fontWeight="800" fill={isGreen ? '#FFFFFF' : '#2B4D59'}>
                    {j.id}
                  </text>
                </g>
              );
            })}

            {/* Hospital B */}
            <rect x="434" y="24" width="26" height="26" rx="6" fill={sceneIdx >= 3 ? '#226B62' : '#FFFFFF'} stroke="#226B62" strokeWidth="2" />
            <text x="447" y="42" textAnchor="middle" fontSize="12" fontWeight="800" fill={sceneIdx >= 3 ? '#FFDC7C' : '#226B62'}>B</text>
            <text x="404" y="16" fontSize="8.5" fontFamily="IBM Plex Mono" fontWeight="700" fill="#226B62">
              {sceneIdx >= 5 ? 'BAY 2 READY · ACK' : 'Hosp B · 17m Care'}
            </text>

            {/* Realistic Top-Down Ambulance */}
            {sceneIdx >= 2 && (
              <g transform={`translate(${ambX}, ${ambY}) rotate(-9)`}>
                <rect x="-15" y="-9" width="30" height="18" rx="4" fill="#FFFFFF" stroke="#2B4D59" strokeWidth="1.8" />
                <rect x="-13" y="-7" width="10" height="14" rx="2" fill="#FFDC7C" />
                <rect x="7" y="-5" width="5" height="10" rx="1" fill="#2B4D59" />
                <circle cx="0" cy="-4" r="2.2" fill="#DA674A" />
                <circle cx="0" cy="4" r="2.2" fill="#39998E" />
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Bottom Interactive Scene Scrubber (01–06) */}
      <div style={{ padding: '14px 18px', borderTop: '1px solid var(--border-neutral)', background: '#FFFFFF' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 10, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.02rem', color: 'var(--color-deep-ocean)' }}>
              {scene.title}
            </div>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{scene.subtitle}</div>
          </div>
          <span className="gg-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <ShieldCheck size={13} color="#226B62" /> Synthetic 18s Loop
          </span>
        </div>

        <div role="tablist" aria-label="Hero simulation scenes" style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 6 }}>
          {SCENES.map((s, idx) => {
            const active = idx === sceneIdx;
            const fillPct = idx < sceneIdx ? 100 : idx === sceneIdx ? ((progress * 6 - sceneIdx) * 100) : 0;
            return (
              <button
                key={s.code}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Jump to ${s.code}: ${s.title}`}
                onClick={() => setElapsedMs(idx * 3000 + 250)}
                style={{ padding: '6px 4px', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
              >
                <div style={{ height: 4, borderRadius: 99, background: 'var(--border-neutral)', overflow: 'hidden', marginBottom: 4 }}>
                  <div style={{ width: `${Math.max(0, Math.min(100, fillPct))}%`, height: '100%', background: '#39998E' }} />
                </div>
                <div
                  className="gg-mono"
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: active ? 700 : 500,
                    color: active ? 'var(--color-deep-ocean)' : 'var(--text-muted)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  0{idx + 1} {s.title.split(' ')[0]}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
