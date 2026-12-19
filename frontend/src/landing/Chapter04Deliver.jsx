import React, { useEffect, useState } from 'react';
import { Lock, Unlock, ShieldCheck, Send, CheckCircle2, ClipboardCheck, Clock } from 'lucide-react';
import { Reveal } from '../components/motion/Reveal';

export function Chapter04Deliver() {
  // Feature 09 — Emergency Medical Passport (Demo role switch, clearly distinguished from real auth)
  const [demoRole, setDemoRole] = useState('bystander'); // bystander | clinician
  const [consentLeft, setConsentLeft] = useState(45);

  // Feature 10 — Digital Trauma Handover
  const [transmitted, setTransmitted] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [prep, setPrep] = useState({ bay: false, neuro: false, ct: false, blood: false });

  useEffect(() => {
    if (demoRole !== 'clinician') return;
    const id = setInterval(() => {
      setConsentLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [demoRole]);

  const unlocked = demoRole === 'clinician' && consentLeft > 0;

  return (
    <section id="chapter-04" className="gg-section gg-section--ivory">
      <div className="gg-container" style={{ display: 'grid', gap: 'var(--space-10)' }}>
        <Reveal>
          <div style={{ borderBottom: '2px solid var(--color-deep-ocean)', paddingBottom: 14 }}>
            <div className="gg-mono" style={{ fontSize: '0.78rem', color: 'var(--color-rescue-teal-dark)', fontWeight: 700 }}>
              CHAPTER 04
            </div>
            <h2 className="gg-h2" style={{ margin: '4px 0 0' }}>
              Deliver appropriate care.
            </h2>
          </div>
        </Reveal>

        {/* Feature 09 — Emergency Medical Passport */}
        <div id="feat-passport" className="gg-grid-12" style={{ alignItems: 'center', scrollMarginTop: 92 }}>
          <div className="gg-col-5">
            <span className="gg-tag gg-tag--neutral" style={{ marginBottom: 10 }}>09 · EMERGENCY MEDICAL PASSPORT</span>
            <h3 className="gg-h3">The right information, at the right moment.</h3>
            <p className="gg-body" style={{ marginBottom: 16 }}>
              Pre-consented critical facts (blood group and severe allergies) stay hidden from
              bystanders and unlock only for authorised clinical roles with time-limited consent.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <button
                type="button"
                className={`gg-btn gg-btn--sm ${demoRole === 'bystander' ? 'gg-btn--coral' : 'gg-btn--secondary'}`}
                onClick={() => setDemoRole('bystander')}
              >
                <Lock size={14} /> Demo Role: Bystander
              </button>
              <button
                type="button"
                className={`gg-btn gg-btn--sm ${demoRole === 'clinician' ? 'gg-btn--primary' : 'gg-btn--secondary'}`}
                onClick={() => {
                  setConsentLeft(45);
                  setDemoRole('clinician');
                }}
              >
                <Unlock size={14} /> Demo Role: ED Clinician
              </button>
            </div>
            <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Note: This interactive toggle demonstrates role-scoped visibility using synthetic data —
              it is not production identity authentication.
            </p>
          </div>

          <div className="gg-col-7">
            <div className="gg-panel" style={{ overflow: 'hidden', borderTop: `5px solid ${unlocked ? 'var(--color-rescue-teal)' : 'var(--color-deep-ocean)'}` }}>
              <div style={{ aspectRatio: '16 / 5.2', overflow: 'hidden', borderBottom: '1px solid var(--border-neutral)' }}>
                <img
                  src="/static/images/handover-team.webp"
                  alt="Paramedic crew verifying patient details on a digital tablet with an emergency physician"
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div style={{ padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                <div>
                  <div className="gg-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    SYNTHETIC CREDENTIAL · PT-2041-A
                  </div>
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.18rem' }}>
                    Emergency Medical Passport
                  </strong>
                </div>
                <span className={`gg-tag ${unlocked ? 'gg-tag--teal' : 'gg-tag--coral'}`}>
                  {unlocked ? <Unlock size={13} /> : <Lock size={13} />}
                  {unlocked ? `PERMITTED · EXPIRES IN ${consentLeft}s` : 'ACCESS RESTRICTED'}
                </span>
              </div>

              {!unlocked ? (
                <div style={{ padding: 20, borderRadius: 12, background: 'var(--surface-ivory)', border: '1px dashed var(--border-strong)', textAlign: 'center' }}>
                  <Lock size={24} color="#2B4D59" style={{ marginBottom: 8 }} />
                  <div style={{ fontWeight: 700, color: 'var(--color-deep-ocean)', marginBottom: 4 }}>
                    {consentLeft === 0 ? 'Consent Window Expired' : 'Hidden From Unauthorised Roles'}
                  </div>
                  <p className="gg-body" style={{ fontSize: '0.88rem' }}>
                    Bystanders and unassigned users cannot view blood group, allergies or emergency contacts.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ padding: 12, borderRadius: 8, background: 'var(--surface-ivory)' }}>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Pre-consented Blood Group</div>
                      <strong className="gg-mono">O Negative (O-)</strong>
                    </div>
                    <div style={{ padding: 12, borderRadius: 8, background: 'var(--surface-soft-coral)' }}>
                      <div style={{ fontSize: '0.76rem', color: 'var(--color-emergency-coral-dark)' }}>Severe Allergy</div>
                      <strong style={{ color: 'var(--color-emergency-coral-dark)' }}>Penicillin (Anaphylaxis)</strong>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <span className="gg-mono">
                      <Clock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      Incident verified · Audit entry recorded
                    </span>
                    <button type="button" className="gg-btn gg-btn--secondary gg-btn--sm" onClick={() => setDemoRole('bystander')}>
                      Return to Locked State
                    </button>
                  </div>
                </div>
              )}
              </div>
            </div>
          </div>
        </div>

        {/* Feature 10 — Digital Trauma Handover */}
        <div id="feat-handover" className="gg-grid-12" style={{ alignItems: 'center', scrollMarginTop: 92 }}>
          <div className="gg-col-6">
            <div className="gg-photo-frame" style={{ aspectRatio: '16 / 10' }}>
              <img
                src="/static/images/trauma-handover.webp"
                alt="Paramedic and hospital emergency doctors coordinating digital trauma handover on a tablet"
                loading="lazy"
              />
            </div>
            <div className="gg-photo-caption">Pre-arrival structured trauma coordination (representative imagery)</div>
          </div>

          <div className="gg-col-6">
            <span className="gg-tag gg-tag--teal" style={{ marginBottom: 10 }}>10 · DIGITAL TRAUMA HANDOVER</span>
            <h3 className="gg-h3">The hospital prepares before the ambulance arrives.</h3>

            <div className="gg-panel" style={{ padding: 20, marginTop: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                <span className="gg-mono" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                  GG-2041 · ALS-104 → HOSPITAL B (ETA 06:20 SIM)
                </span>
                <span className={`gg-tag ${acknowledged ? 'gg-tag--teal' : transmitted ? 'gg-tag--gold' : 'gg-tag--neutral'}`}>
                  {acknowledged ? 'HOSPITAL ACKNOWLEDGED' : transmitted ? 'TRANSMITTED TO ED' : 'DRAFTING IN AMBULANCE'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 14 }}>
                <div style={{ padding: 10, borderRadius: 8, background: 'var(--surface-ivory)' }}>
                  <div className="gg-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>BP (SIM)</div>
                  <strong className="gg-mono">92/58</strong>
                </div>
                <div style={{ padding: 10, borderRadius: 8, background: 'var(--surface-ivory)' }}>
                  <div className="gg-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>SPO2 (SIM)</div>
                  <strong className="gg-mono">91% O2</strong>
                </div>
                <div style={{ padding: 10, borderRadius: 8, background: 'var(--surface-ivory)' }}>
                  <div className="gg-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>GCS (SIM)</div>
                  <strong className="gg-mono">9 / 15</strong>
                </div>
              </div>

              <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-ivory)', marginBottom: 14 }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ClipboardCheck size={15} color="#226B62" /> Human-Controlled ED Prep Checklist
                </div>
                <div style={{ display: 'grid', gap: 6 }}>
                  {[
                    ['bay', 'Trauma Bay 2 cleared'],
                    ['neuro', 'Neurosurgery specialist paged'],
                    ['ct', 'CT-1 scanner held'],
                    ['blood', 'O-Neg units staged (Penicillin allergy noted)'],
                  ].map(([k, lbl]) => (
                    <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={prep[k]} onChange={(e) => setPrep((p) => ({ ...p, [k]: e.target.checked }))} />
                      <span>{lbl}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="gg-btn gg-btn--primary gg-btn--sm" onClick={() => setTransmitted(true)}>
                  <Send size={14} /> {transmitted ? 'Resend Handover' : 'Transmit Pre-Arrival Handover'}
                </button>
                <button
                  type="button"
                  className="gg-btn gg-btn--gold gg-btn--sm"
                  disabled={!transmitted}
                  onClick={() => setAcknowledged(true)}
                >
                  <CheckCircle2 size={14} /> Hospital Acknowledge
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
