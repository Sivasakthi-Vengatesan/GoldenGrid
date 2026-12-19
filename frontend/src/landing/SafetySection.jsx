import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { Reveal } from '../components/motion/Reveal';

const SAFEGUARDS = [
  ['Human-in-the-loop authority', 'Dispatchers and clinicians must approve or override safety-critical recommendations; overrides require a recorded reason.'],
  ['Clinical decision-support boundary', 'CrashSense and Silent Triage provide structured indicators only — never autonomous medical diagnosis or treatment orders.'],
  ['Consent-controlled passport', 'Emergency Medical Passport fields release only when pre-consented, within an active verified emergency window.'],
  ['Role-based visibility', 'Bystanders and traffic officers cannot view medical records; each role sees only task-relevant fields.'],
  ['Data minimisation', 'Temporary episode tags (PT-2041-A) are used instead of broad surveillance; zero facial recognition of victims.'],
  ['Readiness freshness', 'Hospital capabilities carry timestamps and short expiry timers. Expired fields turn Unknown and block blind routing.'],
  ['Auditability', 'View events, confirmations, redirects and overrides are timestamped in the backend SQLite audit log.'],
  ['Offline limitations', 'Rural Rescue Mesh queues unacknowledged packets locally; SMS fallback channels are simulated in this prototype.'],
  ['Emergency service disclaimer', 'GoldenGrid supports authorised responders and does not replace 112, dispatchers, clinicians or statutory emergency services.'],
  ['Synthetic data disclosure', 'All coordinates, waveforms, facility capacities and patient records on this prototype are synthetic demonstration data.'],
];

export function SafetySection() {
  return (
    <section id="safety" className="gg-section gg-section--ivory">
      <div className="gg-container">
        <Reveal>
          <div style={{ maxWidth: 820, marginBottom: 'var(--space-6)' }}>
            <div className="gg-eyebrow">
              <span className="gg-eyebrow__dot" />
              <span>SAFETY, PRIVACY &amp; TRANSPARENCY</span>
            </div>
            <h2 className="gg-h2">Accountability designed into every workflow.</h2>
            <div
              style={{
                padding: '16px 20px',
                borderRadius: 12,
                background: 'var(--surface-soft-gold)',
                border: '1px solid #EED488',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                fontWeight: 600,
                color: 'var(--color-deep-ocean)',
              }}
            >
              <ShieldCheck size={22} color="#226B62" style={{ flexShrink: 0 }} />
              <span>
                GoldenGrid supports authorised emergency responders. It does not replace 112,
                dispatchers, clinicians or existing emergency response services.
              </span>
            </div>
          </div>
        </Reveal>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 14,
          }}
        >
          {SAFEGUARDS.map(([title, desc], idx) => (
            <div
              key={title}
              style={{
                padding: 18,
                borderRadius: 12,
                background: '#FFFFFF',
                border: '1px solid var(--border-neutral)',
              }}
            >
              <div className="gg-mono" style={{ fontSize: '0.72rem', color: 'var(--color-rescue-teal-dark)', fontWeight: 700, marginBottom: 4 }}>
                SAFEGUARD {String(idx + 1).padStart(2, '0')}
              </div>
              <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: '1.05rem', color: 'var(--color-deep-ocean)' }}>
                {title}
              </h3>
              <p className="gg-body" style={{ fontSize: '0.9rem' }}>{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
