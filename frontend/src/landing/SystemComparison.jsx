import React, { useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { Reveal } from '../components/motion/Reveal';

const NODES = [
  { id: 'signal', label: 'Crash Signal', fragX: 54, fragY: 44, coordX: 110, coordY: 56 },
  { id: 'bystander', label: 'Bystander (x2 Dup)', fragX: 48, fragY: 162, coordX: 110, coordY: 224 },
  { id: 'dispatch', label: '112 Dispatcher', fragX: 256, fragY: 36, coordX: 280, coordY: 38 },
  { id: 'ambulance', label: 'Ambulance', fragX: 168, fragY: 244, coordX: 450, coordY: 56 },
  { id: 'traffic', label: 'Traffic Police', fragX: 416, fragY: 234, coordX: 280, coordY: 242 },
  { id: 'hospital', label: 'Hospital', fragX: 444, fragY: 58, coordX: 450, coordY: 224 },
];

const SEVEN_BOTTLENECKS = [
  'Delayed crash detection when riders or drivers cannot call 112.',
  'Fragmented voice handoffs between emergency operators, ambulances and hospitals.',
  'Unverified or duplicate bystander calls causing dispatch confusion.',
  'Routing to the nearest facility instead of a trauma-capable hospital.',
  'Intersection congestion delaying outbound ambulance transit.',
  'Weak rural highway connectivity dropping real-time location updates.',
  'Hospital trauma teams receiving critical patients without pre-arrival preparation.',
];

export function SystemComparison() {
  const [mode, setMode] = useState('goldengrid');
  const [showDetails, setShowDetails] = useState(false);
  const isCoordinated = mode === 'goldengrid';

  return (
    <section className="gg-section">
      <div className="gg-container">
        <Reveal>
          <div className="gg-grid-12" style={{ alignItems: 'end', marginBottom: 'var(--space-6)' }}>
            <div className="gg-col-7">
              <div className="gg-eyebrow">
                <span className="gg-eyebrow__dot" style={{ backgroundColor: 'var(--color-emergency-coral)' }} />
                <span>FRAGMENTATION VS CONNECTION</span>
              </div>
              <h2 className="gg-h2" style={{ marginBottom: 0 }}>
                The emergency begins at impact.
                <br />
                The delay begins with disconnection.
              </h2>
            </div>

            <div className="gg-col-5" style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center' }}>
              <div
                role="group"
                aria-label="Compare fragmented response and GoldenGrid coordinated response"
                style={{
                  display: 'inline-flex',
                  padding: 5,
                  background: 'var(--surface-ivory)',
                  borderRadius: 12,
                  border: '1px solid var(--border-neutral)',
                  gap: 6,
                }}
              >
                <button
                  type="button"
                  className={`gg-btn gg-btn--sm ${!isCoordinated ? 'gg-btn--coral' : 'gg-btn--secondary'}`}
                  style={{ border: 'none' }}
                  onClick={() => setMode('fragmented')}
                >
                  Fragmented Mode
                </button>
                <button
                  type="button"
                  className={`gg-btn gg-btn--sm ${isCoordinated ? 'gg-btn--primary' : 'gg-btn--secondary'}`}
                  style={{ border: 'none' }}
                  onClick={() => setMode('goldengrid')}
                >
                  GoldenGrid Mode
                </button>
              </div>
            </div>
          </div>
        </Reveal>

        <div
          className="gg-panel"
          style={{
            padding: 'clamp(18px, 3vw, 32px)',
            background: 'var(--surface-ivory)',
            borderColor: isCoordinated ? '#BFD8D1' : '#EEC0B3',
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 1.3fr) minmax(260px, 0.7fr)', gap: 28, alignItems: 'center' }} className="gg-comp-grid">
            {/* Aerial Terrain-Backed Network Canvas */}
            <div style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', border: '1px solid var(--border-neutral)', background: '#FFFFFF' }}>
              <img
                src="/static/images/rural-connectivity.webp"
                alt=""
                aria-hidden="true"
                loading="lazy"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.18 }}
              />
              <svg
                viewBox="0 0 560 280"
                role="img"
                aria-label={
                  isCoordinated
                    ? 'GoldenGrid network connecting all six emergency stakeholders around one shared incident timeline'
                    : 'Fragmented emergency response showing disconnected nodes, duplicate signals and conflicting paths'
                }
                style={{ position: 'relative', zIndex: 2, width: '100%', height: 'auto' }}
              >
                {NODES.map((n) => {
                  const nx = isCoordinated ? n.coordX : n.fragX;
                  const ny = isCoordinated ? n.coordY : n.fragY;
                  return (
                    <line
                      key={n.id}
                      x1={nx}
                      y1={ny}
                      x2="280"
                      y2="140"
                      stroke={isCoordinated ? '#226B62' : '#DA674A'}
                      strokeWidth={isCoordinated ? '2.6' : '1.6'}
                      strokeDasharray={isCoordinated ? '0' : '5 7'}
                      opacity={isCoordinated ? 0.95 : 0.5}
                      style={{ transition: 'all 450ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                    />
                  );
                })}

                {!isCoordinated && (
                  <g>
                    <path d="M168 244 Q305 180 444 58" fill="none" stroke="#FFAA67" strokeWidth="2.4" strokeDasharray="4 4" />
                    <rect x="200" y="122" width="160" height="36" rx="8" fill="#FCEEEB" stroke="#DA674A" strokeWidth="1.5" />
                    <text x="280" y="138" textAnchor="middle" fontSize="10" fontWeight="700" fill="#A53B20">
                      NO SHARED TIMELINE
                    </text>
                    <text x="280" y="151" textAnchor="middle" fontSize="8.5" fontFamily="IBM Plex Mono" fill="#A53B20">
                      Duplicate calls · Wrong Hosp
                    </text>
                  </g>
                )}

                {isCoordinated && (
                  <g>
                    <circle cx="280" cy="140" r="46" fill="#2B4D59" stroke="#FFDC7C" strokeWidth="3.5" />
                    <text x="280" y="136" textAnchor="middle" fontSize="12" fontWeight="800" fontFamily="Manrope" fill="#FFFFFF">
                      GG-2041
                    </text>
                    <text x="280" y="151" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono" fill="#FFDC7C">
                      1 Verified Twin
                    </text>
                  </g>
                )}

                {NODES.map((n) => {
                  const nx = isCoordinated ? n.coordX : n.fragX;
                  const ny = isCoordinated ? n.coordY : n.fragY;
                  const label = isCoordinated && n.id === 'bystander' ? 'Merged Reports' : n.label;
                  return (
                    <motion.g
                      key={n.id}
                      animate={{ x: nx, y: ny }}
                      transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                    >
                      <rect
                        x="-54"
                        y="-16"
                        width="108"
                        height="32"
                        rx="8"
                        fill="#FFFFFF"
                        stroke={isCoordinated ? '#39998E' : '#DA674A'}
                        strokeWidth="1.8"
                      />
                      <text x="0" y="4" textAnchor="middle" fontSize="10.5" fontWeight="700" fontFamily="Inter" fill="#2B4D59">
                        {label}
                      </text>
                    </motion.g>
                  );
                })}
              </svg>
            </div>

            <div style={{ display: 'grid', gap: 14 }}>
              <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border-neutral)', aspectRatio: '16 / 9' }}>
                <img
                  src={isCoordinated ? '/static/images/command-centre.webp' : '/static/images/rural-highway.webp'}
                  alt={isCoordinated ? 'Coordinated 112 dispatch control room' : 'Isolated rural highway curve'}
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              <div
                style={{
                  padding: 16,
                  borderRadius: 12,
                  background: '#FFFFFF',
                  border: `1px solid ${isCoordinated ? '#BFD8D1' : '#EEC0B3'}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  {isCoordinated ? <CheckCircle2 size={18} color="#226B62" /> : <AlertCircle size={18} color="#A53B20" />}
                  <h3 className="gg-h3" style={{ margin: 0, fontSize: '1.12rem' }}>
                    {isCoordinated ? 'GoldenGrid Coordinated State' : 'Fragmented Status Quo'}
                  </h3>
                </div>
                <p className="gg-body" style={{ fontSize: '0.92rem' }}>
                  {isCoordinated
                    ? 'Duplicate reports merge into GG-2041, every role shares the same verified timeline, and ambulances route directly to capability-ready trauma bays.'
                    : 'Phone calls repeat location details, duplicate reports split dispatcher attention, and ambulances risk reaching unready hospitals requiring secondary transfers.'}
                </p>
              </div>

              <button
                type="button"
                className="gg-btn gg-btn--secondary"
                aria-expanded={showDetails}
                onClick={() => setShowDetails((v) => !v)}
                style={{ justifyContent: 'space-between' }}
              >
                <span>Inspect all 7 systemic bottlenecks</span>
                {showDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>

              {showDetails && (
                <ul
                  style={{
                    margin: 0,
                    padding: '12px 16px 12px 28px',
                    background: '#FFFFFF',
                    borderRadius: 10,
                    border: '1px solid var(--border-neutral)',
                    display: 'grid',
                    gap: 6,
                    fontSize: '0.86rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {SEVEN_BOTTLENECKS.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @media (max-width: 960px) {
          .gg-comp-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
