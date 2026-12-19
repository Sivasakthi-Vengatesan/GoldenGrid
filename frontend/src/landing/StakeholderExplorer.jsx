import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUpRight, Shield } from 'lucide-react';
import { Reveal } from '../components/motion/Reveal';

const ROLES = [
  {
    id: 'victim',
    title: 'Victims',
    summary: 'Help without typing or explaining location.',
    permitted: 'Voice-first verification, cancellation window, calm help ETA and consent-controlled medical passport.',
    preview: 'Crash detected -> 20s cancel/help check -> live responder arrival status.',
    photo: '/static/images/rural-connectivity.webp',
    alt: 'Rural highway corridor where crash signal originates',
    route: '/platform?role=victim',
  },
  {
    id: 'bystander',
    title: 'Bystanders',
    summary: 'Simple, safe instructions in seconds.',
    permitted: 'No-login Silent Triage reporting and scene hazard flagging. Never sees victim medical records.',
    preview: '4-tap observation flow (victims, consciousness, bleeding, hazards) -> merges into GG-2041.',
    photo: '/static/images/connected-response.webp',
    alt: 'Responders coordinating calmly beside an ambulance',
    route: '/platform?role=victim',
  },
  {
    id: 'dispatcher',
    title: 'Dispatchers',
    summary: 'One trusted operational picture.',
    permitted: 'Full incident evidence, confidence breakdown, ambulance/hospital ranking and mandatory-reason overrides.',
    preview: '3-panel Command Centre: Operational Map + Decision Support + Shared Incident Timeline.',
    photo: '/static/images/command-centre.webp',
    alt: 'Namma 112 emergency dispatch centre with operators and wall maps',
    route: '/command-centre',
  },
  {
    id: 'responder',
    title: 'First Responders',
    summary: 'Fast directions and safe scene tasks.',
    permitted: 'Verified alert, scene navigation, hazard alerts and guided assessment. No full patient history.',
    preview: 'RESP-07 alerted 4 min away with bleed-control prompt and scene coordinates.',
    photo: '/static/images/connected-response.webp',
    alt: 'First responder team checking digital tablet beside emergency vehicle',
    route: '/responder',
  },
  {
    id: 'ambulance',
    title: 'Ambulance Crews',
    summary: 'Scene risk, status and destination.',
    permitted: 'Driver-safe controls, Moving Green Corridor indicators and Digital Trauma Handover transmission.',
    preview: 'ALS-104 progression (En Route -> On Scene -> Transporting) + structured ED pre-alert.',
    photo: '/static/images/hero-highway.webp',
    alt: 'Indian emergency ambulance moving along national highway',
    route: '/ambulance',
  },
  {
    id: 'hospital',
    title: 'Hospital Operators',
    summary: 'Advance warning and accurate ETA.',
    permitted: 'Readiness heartbeat management, accept/redirect decisions, prep checklist and audited medical passport.',
    preview: 'Pre-arrival vitals, allergy alerts, Bay 2 prep checklist and TTL readiness controls.',
    photo: '/static/images/trauma-capability.webp',
    alt: 'Hospital emergency trauma care team preparing bay',
    route: '/hospital',
  },
  {
    id: 'traffic',
    title: 'Traffic Authorities',
    summary: 'Where and when to clear ahead.',
    permitted: 'Scoped corridor route segments and 5 junction priority states only — zero patient health data.',
    preview: 'J1–J5 moving corridor priority request/approve/release console.',
    photo: '/static/images/green-corridor.webp',
    alt: 'Aerial road intersection traffic view',
    route: '/traffic-control',
  },
];

export function StakeholderExplorer({ onNavigate }) {
  const [idx, setIdx] = useState(2); // Dispatcher default
  const role = ROLES[idx];

  return (
    <section className="gg-section">
      <div className="gg-container">
        <Reveal>
          <div style={{ maxWidth: 780, marginBottom: 'var(--space-5)' }}>
            <div className="gg-eyebrow">
              <span className="gg-eyebrow__dot" />
              <span>STAKEHOLDER ECOSYSTEM</span>
            </div>
            <h2 className="gg-h2">Seven roles, scoped to what each person needs.</h2>
            <p className="gg-lead" style={{ marginBottom: 0 }}>
              Select a role to inspect its permitted view and launch its live workspace.
            </p>
          </div>
        </Reveal>

        {/* Horizontal Interactive Role Selector Rail */}
        <div
          role="tablist"
          aria-label="Emergency stakeholder roles"
          style={{
            display: 'flex',
            gap: 8,
            flexWrap: 'wrap',
            marginBottom: 'var(--space-5)',
            paddingBottom: 12,
            borderBottom: '1px solid var(--border-neutral)',
          }}
        >
          {ROLES.map((r, i) => {
            const active = i === idx;
            return (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`gg-btn gg-btn--sm ${active ? 'gg-btn--primary' : 'gg-btn--secondary'}`}
                onClick={() => setIdx(i)}
              >
                {r.title}
              </button>
            );
          })}
        </div>

        {/* Dynamic Role Stage */}
        <AnimatePresence mode="wait">
          <motion.div
            key={role.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="gg-panel"
            style={{ overflow: 'hidden' }}
          >
            <div className="gg-grid-12" style={{ gap: 0, alignItems: 'stretch' }}>
              <div className="gg-col-6" style={{ minHeight: 300 }}>
                <img
                  src={role.photo}
                  alt={role.alt}
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div className="gg-col-6" style={{ padding: 'clamp(24px, 4vw, 44px)', display: 'grid', gap: 16, alignContent: 'center' }}>
                <div className="gg-mono" style={{ fontSize: '0.76rem', color: 'var(--color-rescue-teal-dark)', fontWeight: 700 }}>
                  ROLE 0{idx + 1} / 07 · {role.title.toUpperCase()}
                </div>
                <h3 className="gg-h3" style={{ margin: 0 }}>{role.summary}</h3>

                <div style={{ padding: 14, borderRadius: 10, background: 'var(--surface-ivory)', border: '1px solid var(--border-neutral)' }}>
                  <div className="gg-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Shield size={12} color="#226B62" /> PERMITTED RESPONSIBILITIES &amp; DATA SCOPE
                  </div>
                  <p className="gg-body" style={{ fontSize: '0.92rem', marginTop: 4 }}>{role.permitted}</p>
                </div>

                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  <strong>Interface flow:</strong> {role.preview}
                </div>

                <div>
                  <button
                    type="button"
                    className="gg-btn gg-btn--primary"
                    onClick={() => onNavigate(role.route)}
                  >
                    Open {role.title} Workspace
                    <ArrowUpRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
