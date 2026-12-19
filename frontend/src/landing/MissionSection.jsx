import React from 'react';
import { Reveal } from '../components/motion/Reveal';

const PILLARS = [
  { num: '01', title: 'Detect faster.', detail: 'Multi-signal fusion & no-login bystander reporting.' },
  { num: '02', title: 'Coordinate intelligently.', detail: 'Shared incident twin across 112, ambulance & traffic.' },
  { num: '03', title: 'Reach appropriate care sooner.', detail: 'Capable hospital selection & pre-arrival prep.' },
];

export function MissionSection() {
  return (
    <section id="how-it-works" className="gg-section gg-section--ivory">
      <div className="gg-container">
        <Reveal>
          <div className="gg-grid-12" style={{ alignItems: 'end', marginBottom: 'var(--space-6)' }}>
            <div className="gg-col-7">
              <div className="gg-eyebrow">
                <span className="gg-eyebrow__dot" />
                <span>THE GOLDENGRID MISSION</span>
              </div>
              <h2 className="gg-h2" style={{ marginBottom: 0 }}>
                One incident.
                <br />
                One connected response.
              </h2>
            </div>
            <div className="gg-col-5">
              <p className="gg-lead" style={{ marginBottom: 0 }}>
                Emergency care should not depend on disconnected systems coordinating by chance.
              </p>
            </div>
          </div>
        </Reveal>

        {/* Full-Width Editorial Photographic Composition with Integrated Connected Pillars */}
        <Reveal delay={90}>
          <div
            style={{
              position: 'relative',
              borderRadius: 18,
              overflow: 'hidden',
              border: '1px solid var(--border-neutral)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
              <div style={{ position: 'relative', minHeight: 340 }}>
                <img
                  src="/static/images/connected-response.webp"
                  alt="Emergency medical responders coordinating beside an ambulance in natural daylight"
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div style={{ position: 'relative', minHeight: 340 }}>
                <img
                  src="/static/images/hero-highway.webp"
                  alt="Indian emergency ambulance moving along a sunlit national highway"
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
            </div>

            {/* Integrated 3-Pillar Strip Linked by Animated SVG Route Line */}
            <div
              style={{
                position: 'relative',
                padding: 'clamp(22px, 3vw, 36px)',
                background: '#FFFFFF',
                borderTop: '1px solid var(--border-neutral)',
              }}
            >
              {/* Connecting Horizontal Route Line (Desktop) */}
              <svg
                viewBox="0 0 900 18"
                aria-hidden="true"
                style={{ width: '100%', height: 18, marginBottom: 12, display: 'block' }}
              >
                <line x1="20" y1="9" x2="880" y2="9" stroke="#DCE5E2" strokeWidth="3" strokeLinecap="round" />
                <line x1="20" y1="9" x2="880" y2="9" stroke="#39998E" strokeWidth="3" strokeDasharray="8 6" />
                <circle cx="20" cy="9" r="6" fill="#DA674A" />
                <circle cx="450" cy="9" r="6" fill="#FFDC7C" stroke="#2B4D59" strokeWidth="2" />
                <circle cx="880" cy="9" r="6" fill="#226B62" />
              </svg>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 24,
                }}
              >
                {PILLARS.map((p) => (
                  <div key={p.num}>
                    <div className="gg-mono" style={{ fontSize: '0.75rem', color: 'var(--color-rescue-teal-dark)', fontWeight: 600 }}>
                      PILLAR {p.num}
                    </div>
                    <h3 className="gg-h3" style={{ margin: '4px 0 6px', fontSize: '1.3rem' }}>
                      {p.title}
                    </h3>
                    <p className="gg-body" style={{ fontSize: '0.94rem' }}>
                      {p.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
