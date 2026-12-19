import React from 'react';
import { Reveal } from '../components/motion/Reveal';

const STAGE_BARS = [
  {
    stage: 'Detection + Verification',
    baseline: 8.0,
    goldengrid: 0.6,
    note: 'Synthetic scenario: 12s detection + 24s verification = 36s (0.6 min). Prototype verification-stage target is under 30s (separate from detection).',
  },
  {
    stage: 'Dispatch Decision',
    baseline: 5.0,
    goldengrid: 0.8,
    note: 'Synthetic scenario: 48s (0.8 min) within <60s prototype target vs 5.0m baseline estimate.',
  },
  {
    stage: 'Transit + Avoidable Transfer Risk',
    baseline: 49.0,
    goldengrid: 17.5,
    note: 'Synthetic scenario: routing directly to Hospital B avoids an estimated 38m secondary transfer from Hospital A.',
  },
  {
    stage: 'ED Arrival Preparation',
    baseline: 7.0,
    goldengrid: 0.0,
    note: 'Parallel pre-arrival trauma bay preparation eliminates post-arrival setup wait in simulation.',
  },
];

export function ImpactSection() {
  return (
    <section id="impact" className="gg-section">
      <div className="gg-container">
        <Reveal>
          <div className="gg-grid-12" style={{ alignItems: 'end', marginBottom: 'var(--space-6)' }}>
            <div className="gg-col-7">
              <div className="gg-eyebrow">
                <span className="gg-eyebrow__dot" />
                <span>IMPACT &amp; FEASIBILITY</span>
              </div>
              <h2 className="gg-h2" style={{ marginBottom: 0 }}>
                Less avoidable delay. Better coordinated care.
              </h2>
            </div>
            <div className="gg-col-5">
              <p className="gg-body">
                GoldenGrid measures reduction in avoidable operational delay on a consistent 0–60
                minute scale. No clinical mortality reduction or lives-saved claims are made at
                prototype stage.
              </p>
            </div>
          </div>
        </Reveal>

        <div className="gg-grid-12" style={{ alignItems: 'start' }}>
          {/* Left 7 Cols: Consistent-Scale Comparative Funnel */}
          <div className="gg-col-7">
            <div className="gg-panel" style={{ padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
                <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.18rem' }}>
                  Synthetic Scenario Comparison (0–60 min scale)
                </h3>
                <span className="gg-tag gg-tag--gold">SYNTHETIC SCENARIO ASSUMPTION</span>
              </div>

              <div style={{ display: 'grid', gap: 18 }}>
                {STAGE_BARS.map((row) => (
                  <div key={row.stage}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                      <strong style={{ color: 'var(--color-deep-ocean)' }}>{row.stage}</strong>
                      <span className="gg-mono" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        Baseline {row.baseline}m vs GoldenGrid {row.goldengrid}m
                      </span>
                    </div>
                    <div style={{ display: 'grid', gap: 5 }}>
                      <div style={{ height: 9, borderRadius: 99, background: '#EAEFEF', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.min(100, (row.baseline / 60) * 100)}%`, height: '100%', background: '#DA674A' }} />
                      </div>
                      <div style={{ height: 9, borderRadius: 99, background: '#EAEFEF', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.max(1.5, (row.goldengrid / 60) * 100)}%`, height: '100%', background: '#39998E' }} />
                      </div>
                    </div>
                    <p style={{ margin: '5px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{row.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Explicit Classification of Evidence & Targets */}
          <div className="gg-col-5" style={{ display: 'grid', gap: 12 }}>
            {[
              {
                tag: 'SYNTHETIC ASSUMPTIONS',
                tone: 'gg-tag--gold',
                num: '69.0m -> 18.9m',
                desc: 'Total synthetic scenario time-to-appropriate-care comparison; all travel, readiness and delay numbers are modelled inputs, not field measurements.',
              },
              {
                tag: 'PROTOTYPE TARGETS',
                tone: 'gg-tag--teal',
                num: '<30s / <60s / >=90%',
                desc: 'Target verification under 30s (separate from 12s detection), dispatch decision under 60s, and >=90% fallback packet delivery in simulation.',
              },
              {
                tag: 'MEASURED SIMULATION RESULTS',
                tone: 'gg-tag--neutral',
                num: '2/2 pytest suites',
                desc: 'Automated workflow tests verify state transitions, override enforcement and packet flushing — interactive walkthroughs do not prove production reliability.',
              },
              {
                tag: 'PROPOSED PILOT & UNVERIFIED IMPACT',
                tone: 'gg-tag--amber',
                num: '10–20 Amb · 3–5 Hosp',
                desc: 'Planned staged shadow corridor pilot before live deployment. Clinical outcomes and real-world mortality impact remain unverified pending field trials.',
              },
            ].map((card) => (
              <div key={card.tag} className="gg-panel" style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                  <span className={`gg-tag ${card.tone}`}>{card.tag}</span>
                  <span className="gg-mono" style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--color-deep-ocean)' }}>
                    {card.num}
                  </span>
                </div>
                <p className="gg-body" style={{ fontSize: '0.88rem' }}>{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
