import React, { useState } from 'react';
import { Play, Layers } from 'lucide-react';
import { Reveal } from '../components/motion/Reveal';

const LAYERS = [
  {
    num: '01',
    name: 'Input Layer',
    status: 'SIMULATED INPUTS IN PROTOTYPE · PILOT ADAPTERS PLANNED',
    plain: 'Accepts crash telemetry, vehicle emergency triggers, toll-plaza alerts and no-login bystander reports.',
    impl: 'Simulated CrashSense JSON payloads & Bystander Web form endpoints (/api/demo/crash, /api/incident/bystander-report).',
  },
  {
    num: '02',
    name: 'Event Gateway',
    status: 'IMPLEMENTED IN PROTOTYPE',
    plain: 'Validates schemas, assigns trust level, normalises highway KM coordinates and parses compact SMS fallback packets.',
    impl: 'FastAPI Pydantic v2 validation + RuralRescueMesh GG1|...|CHK encoder.',
  },
  {
    num: '03',
    name: 'Safety Intelligence',
    status: 'IMPLEMENTED IN PROTOTYPE',
    plain: 'Computes explainable confidence scores, merges duplicate reports and flags missing telemetry.',
    impl: 'CrashSenseEngine & spatial-temporal IncidentMerge clustering in app/engines.py.',
  },
  {
    num: '04',
    name: 'Incident Orchestration',
    status: 'IMPLEMENTED IN PROTOTYPE',
    plain: 'Maintains the authoritative Digital Twin state machine, deadlines and timestamped audit records.',
    impl: 'Server-authoritative GoldenGridStore, WebSocket /ws broadcast & SQLite audit log.',
  },
  {
    num: '05',
    name: 'Decision-Support Engines',
    status: 'IMPLEMENTED IN PROTOTYPE · TRAFFIC/EHR ADAPTERS PLANNED',
    plain: 'Ranks ambulances and trauma-capable hospitals using expiring readiness heartbeats and corridor lookahead.',
    impl: 'AmbulanceDispatchEngine, RightHospitalEngine & MovingGreenCorridorEngine.',
  },
  {
    num: '06',
    name: 'Role Interfaces',
    status: 'IMPLEMENTED IN PROTOTYPE',
    plain: 'Serves scoped interfaces for victims, bystanders, dispatchers, responders, ambulances, hospitals and traffic officers.',
    impl: 'Code-split React operational consoles at /platform, /command-centre, /hospital, /ambulance, /responder, /traffic-control.',
  },
  {
    num: '07',
    name: 'Analytics',
    status: 'IMPLEMENTED WITH SYNTHETIC BASELINE',
    plain: 'Compares stage durations, override reasons and fallback packet delivery rates for post-incident learning.',
    impl: 'AnalyticsEngine funnel comparison & Rural Rescue Mesh telemetry.',
  },
];

export function ArchitectureExperience() {
  const [active, setActive] = useState(0);
  const [tracing, setTracing] = useState(false);

  const runTrace = () => {
    setTracing(true);
    setActive(0);
    let step = 0;
    const id = setInterval(() => {
      step += 1;
      if (step >= LAYERS.length) {
        clearInterval(id);
        setTracing(false);
      } else {
        setActive(step);
      }
    }, 450);
  };

  return (
    <section id="technology" className="gg-section gg-section--ivory">
      <div className="gg-container">
        <Reveal>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 20, marginBottom: 'var(--space-6)' }}>
            <div style={{ maxWidth: 740 }}>
              <div className="gg-eyebrow">
                <span className="gg-eyebrow__dot" />
                <span>SYSTEM ARCHITECTURE</span>
              </div>
              <h2 className="gg-h2" style={{ marginBottom: 0 }}>
                Exploded seven-layer emergency stack.
              </h2>
            </div>

            <button type="button" className="gg-btn gg-btn--gold" disabled={tracing} onClick={runTrace}>
              <Play size={15} /> {tracing ? 'Tracing Synthetic Incident...' : 'Trace Synthetic Incident'}
            </button>
          </div>
        </Reveal>

        <div className="gg-grid-12" style={{ alignItems: 'center' }}>
          {/* Left 7 Cols: Exploded Isometric Layered Architecture SVG */}
          <div className="gg-col-7">
            <div className="gg-panel" style={{ padding: 20 }}>
              <svg viewBox="0 0 520 390" role="img" aria-label="Exploded seven-layer GoldenGrid architecture stack" style={{ width: '100%', height: 'auto' }}>
                {LAYERS.map((layer, idx) => {
                  const y = 32 + idx * 48;
                  const isSel = idx === active;
                  return (
                    <g
                      key={layer.num}
                      onClick={() => setActive(idx)}
                      style={{ cursor: 'pointer', transition: 'transform 220ms ease' }}
                      transform={isSel ? 'translate(10, 0)' : 'translate(0, 0)'}
                    >
                      {/* Isometric slab */}
                      <polygon
                        points={`60,${y + 16} 260,${y} 450,${y + 16} 250,${y + 32}`}
                        fill={isSel ? '#2B4D59' : idx % 2 === 0 ? '#EAF3F0' : '#FFFFFF'}
                        stroke={isSel ? '#FFDC7C' : '#39998E'}
                        strokeWidth={isSel ? '2.4' : '1.4'}
                      />
                      <text
                        x="255"
                        y={y + 20}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="700"
                        fontFamily="Manrope"
                        fill={isSel ? '#FFFFFF' : '#2B4D59'}
                      >
                        {layer.num} · {layer.name}
                      </text>
                      {isSel && (
                        <circle cx="48" cy={y + 16} r="6" fill="#DA674A" />
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Right 5 Cols: Selected Layer Specification */}
          <div className="gg-col-5">
            <div className="gg-panel" style={{ padding: 28 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                <span className="gg-mono" style={{ fontSize: '0.78rem', color: 'var(--color-rescue-teal-dark)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Layers size={15} /> LAYER {LAYERS[active].num} OF 07
                </span>
                <span className={`gg-tag ${LAYERS[active].status.includes('PLANNED') ? 'gg-tag--amber' : 'gg-tag--teal'}`}>
                  {LAYERS[active].status.includes('PLANNED') ? 'Prototype + Planned Pilot' : 'Implemented'}
                </span>
              </div>

              <h3 className="gg-h3">{LAYERS[active].name}</h3>
              <p className="gg-lead" style={{ fontSize: '1.05rem' }}>{LAYERS[active].plain}</p>

              <div style={{ padding: 14, borderRadius: 10, background: 'var(--surface-ivory)', border: '1px solid var(--border-neutral)' }}>
                <div className="gg-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  IMPLEMENTATION STATUS: {LAYERS[active].status}
                </div>
                <div className="gg-mono" style={{ fontSize: '0.84rem', color: 'var(--color-deep-ocean)', marginTop: 6 }}>
                  {LAYERS[active].impl}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
