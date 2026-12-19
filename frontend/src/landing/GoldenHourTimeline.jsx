import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Clock } from 'lucide-react';
import { usePrefersReducedMotion } from '../components/motion/ReducedMotion';

const STAGES = [
  {
    num: '01',
    name: 'Detect',
    elapsed: 'T+00:12 (sim)',
    purpose: 'Multi-signal sensors, vehicle alerts or human inputs generate a candidate incident.',
    outcome: 'Eliminates silent wait time when crash victims cannot call 112.',
    photo: '/static/images/rural-connectivity.webp',
    alt: 'Aerial Indian rural highway where crash signals are detected',
  },
  {
    num: '02',
    name: 'Verify',
    elapsed: 'T+00:28 (sim)',
    purpose: 'Short cancellation countdown, voice check and bystander merge confirm severity.',
    outcome: 'Separates potholes/false drops from genuine highway crashes.',
    photo: '/static/images/command-centre.webp',
    alt: '112 emergency control room verifying incoming crash evidence',
  },
  {
    num: '03',
    name: 'Triage',
    elapsed: 'T+00:45 (sim)',
    purpose: 'Silent Triage captures victim count, consciousness, bleeding, entrapment and fire.',
    outcome: 'Produces structured risk cues — never autonomous diagnosis.',
    photo: '/static/images/connected-response.webp',
    alt: 'Paramedics reviewing preliminary triage observations on tablet',
  },
  {
    num: '04',
    name: 'Dispatch',
    elapsed: 'T+01:05 (sim)',
    purpose: 'System recommends ALS vs BLS ambulance and verified responder; human confirms.',
    outcome: 'Right equipment and nearest trained first aid move immediately.',
    photo: '/static/images/hero-highway.webp',
    alt: 'Indian ambulance dispatched along national highway corridor',
  },
  {
    num: '05',
    name: 'Match',
    elapsed: 'T+01:22 (sim)',
    purpose: 'Right Hospital Engine evaluates travel time, capability and readiness heartbeat.',
    outcome: 'Bypasses incompatible facilities to avoid secondary transfers.',
    photo: '/static/images/trauma-capability.webp',
    alt: 'Hospital trauma team and emergency care bay readiness',
  },
  {
    num: '06',
    name: 'Coordinate',
    elapsed: 'T+04:10 (sim)',
    purpose: 'Shared Digital Twin, Moving Green Corridor and Rural Rescue Mesh keep roles synced.',
    outcome: 'Continuity holds even across weak 2G or offline rural stretches.',
    photo: '/static/images/green-corridor.webp',
    alt: 'Aerial road intersection supporting moving green corridor clearance',
  },
  {
    num: '07',
    name: 'Hand over',
    elapsed: 'T+15:40 (sim)',
    purpose: 'Structured pre-arrival trauma card transmits vitals, allergies and ETA to ED.',
    outcome: 'Trauma bay and specialists prepare before ambulance arrival.',
    photo: '/static/images/trauma-handover.webp',
    alt: 'Emergency doctors and paramedic coordinating structured patient handover',
  },
  {
    num: '08',
    name: 'Learn',
    elapsed: 'Post-incident',
    purpose: 'Anonymised stage durations and override logs reveal corridor bottlenecks.',
    outcome: 'Continuous operational learning without exposing patient identity.',
    photo: '/static/images/dispatch-centre.webp',
    alt: 'Operations coordination centre reviewing response analytics',
  },
];

export function GoldenHourTimeline() {
  const reduced = usePrefersReducedMotion();
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(false);
  const stepRefs = useRef([]);

  useEffect(() => {
    if (reduced || playing || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) {
          const idx = Number(visible[0].target.getAttribute('data-stage-idx'));
          if (!Number.isNaN(idx)) setSelected(idx);
        }
      },
      { rootMargin: '-32% 0px -48% 0px', threshold: [0.25, 0.6] }
    );
    stepRefs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [playing, reduced]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setSelected((s) => (s + 1) % STAGES.length);
    }, 2400);
    return () => clearInterval(id);
  }, [playing]);

  const current = STAGES[selected];
  const ringR = 76;
  const ringC = 2 * Math.PI * ringR;
  const dashOffset = ringC * (1 - (selected + 1) / STAGES.length);

  return (
    <section className="gg-section gg-section--ivory">
      <div className="gg-container">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 20,
            flexWrap: 'wrap',
            marginBottom: 'var(--space-6)',
          }}
        >
          <div style={{ maxWidth: 740 }}>
            <div className="gg-eyebrow">
              <span className="gg-eyebrow__dot" style={{ backgroundColor: 'var(--color-golden-hour-dark)' }} />
              <span>THE GOLDEN HOUR JOURNEY</span>
            </div>
            <h2 className="gg-h2">60 minutes. Countless decisions. One coordinated mission.</h2>
            <p className="gg-body" style={{ maxWidth: '60ch' }}>
              Scroll through the eight stages or step manually. Note: the “Golden Hour” is an
              emergency-care coordination concept, not a guaranteed clinical survival deadline.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="gg-btn gg-btn--primary gg-btn--sm" onClick={() => setPlaying((p) => !p)}>
              {playing ? <Pause size={14} /> : <Play size={14} />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              className="gg-btn gg-btn--secondary gg-btn--sm"
              onClick={() => {
                setPlaying(false);
                setSelected(0);
              }}
            >
              <RotateCcw size={14} /> Replay
            </button>
          </div>
        </div>

        <div className="gg-grid-12" style={{ alignItems: 'start' }}>
          {/* Sticky Left Documentary Stage + Dial */}
          <div className="gg-col-5 gg-sticky-dial">
            <div className="gg-panel" style={{ overflow: 'hidden' }}>
              <div style={{ position: 'relative', aspectRatio: '16 / 9', overflow: 'hidden', borderBottom: '1px solid var(--border-neutral)' }}>
                <img
                  src={current.photo}
                  alt={current.alt}
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <span
                  className="gg-mono"
                  style={{
                    position: 'absolute',
                    left: 12,
                    bottom: 12,
                    padding: '4px 10px',
                    borderRadius: 6,
                    background: 'rgba(27,51,60,0.88)',
                    color: '#FFDC7C',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                  }}
                >
                  STAGE {current.num} · {current.name.toUpperCase()}
                </span>
              </div>

              <div style={{ padding: '20px 22px', display: 'grid', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                  <svg width="176" height="176" viewBox="0 0 176 176" aria-hidden="true" style={{ flexShrink: 0 }}>
                    <circle cx="88" cy="88" r={ringR} fill="none" stroke="#DCE5E2" strokeWidth="10" />
                    <circle
                      cx="88"
                      cy="88"
                      r={ringR}
                      fill="none"
                      stroke="#39998E"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringC}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 88 88)"
                      style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                    />
                    <circle cx="88" cy="88" r="60" fill="#FFF7E5" stroke="#FFDC7C" strokeWidth="2" />
                    <text x="88" y="74" textAnchor="middle" fontFamily="IBM Plex Mono" fontSize="10" fill="#5E7278">
                      STAGE {current.num}/08
                    </text>
                    <text x="88" y="96" textAnchor="middle" fontFamily="Manrope" fontSize="19" fontWeight="800" fill="#2B4D59">
                      {current.name}
                    </text>
                    <text x="88" y="114" textAnchor="middle" fontFamily="IBM Plex Mono" fontSize="10" fontWeight="600" fill="#226B62">
                      {current.elapsed}
                    </text>
                  </svg>

                  <div style={{ padding: '12px 14px', borderRadius: 10, background: 'var(--surface-ivory)', borderLeft: '4px solid var(--color-rescue-teal)' }}>
                    <div className="gg-mono" style={{ fontSize: '0.7rem', color: 'var(--color-rescue-teal-dark)', fontWeight: 700 }}>
                      OPERATIONAL OUTCOME
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.94rem', color: 'var(--color-deep-ocean)', marginTop: 4 }}>
                      {current.outcome}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right 8-Stage Road Path List */}
          <div className="gg-col-7" style={{ display: 'grid', gap: 12 }}>
            {STAGES.map((st, idx) => {
              const active = idx === selected;
              return (
                <button
                  key={st.num}
                  type="button"
                  data-stage-idx={idx}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    setPlaying(false);
                    setSelected(idx);
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '18px 20px',
                    borderRadius: 14,
                    border: active ? '2px solid var(--color-deep-ocean)' : '1px solid var(--border-neutral)',
                    background: active ? '#FFFFFF' : 'rgba(255,255,255,0.75)',
                    boxShadow: active ? 'var(--shadow-sm)' : 'none',
                    cursor: 'pointer',
                    display: 'grid',
                    gap: 6,
                    transition: 'all 220ms ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span
                        className="gg-mono"
                        style={{
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: active ? 'var(--color-golden-hour)' : 'var(--surface-ivory)',
                          color: 'var(--color-deep-ocean)',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                        }}
                      >
                        {st.num}
                      </span>
                      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.16rem', color: 'var(--color-deep-ocean)' }}>
                        {st.name}
                      </span>
                    </div>
                    <span className="gg-mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={12} /> {st.elapsed}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.94rem', color: 'var(--text-secondary)' }}>{st.purpose}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <style>{`
        .gg-sticky-dial {
          position: sticky;
          top: 96px;
        }
        @media (max-width: 1080px), (prefers-reduced-motion: reduce) {
          .gg-sticky-dial {
            position: static;
          }
        }
      `}</style>
    </section>
  );
}
