import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  GitMerge,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react';
import { Reveal } from '../components/motion/Reveal';

const SENSOR_MODES = {
  crash: {
    badge: '6.4g Highway Impact (Simulated)',
    score: 88,
    stateLabel: 'POSSIBLE INCIDENT -> ESCALATED TO VERIFIED (WITH BYSTANDER MERGE)',
    decelPath: 'M 0 42 L 42 42 L 60 39 L 76 6 L 92 78 L 108 16 L 126 62 L 146 41 L 340 42',
    tiltPath: 'M 0 60 L 72 60 L 94 18 L 340 16',
    immobilePath: 'M 0 62 L 88 62 L 116 24 L 340 24',
    photo: '/static/images/rural-highway.webp',
    factors: [
      { name: 'Deceleration spike', val: '6.4g sudden drop', pts: '+30' },
      { name: 'Orientation shift', val: '78° rollover tilt sustained', pts: '+18' },
      { name: 'Post-impact immobility', val: '28s stationary on NH-48', pts: '+22' },
      { name: 'Voice check', val: 'No response after 20s window', pts: '+10' },
      { name: 'Corroboration / blackspot', val: 'NH-48 KM 40 curve', pts: '+8' },
    ],
  },
  pothole: {
    badge: '2.8g Pothole / Phone Drop (Simulated)',
    score: 27,
    stateLabel: 'DISMISSED AS FALSE ALERT (USER CANCELLED)',
    decelPath: 'M 0 42 L 70 42 L 84 22 L 98 58 L 114 41 L 340 42',
    tiltPath: 'M 0 60 L 82 60 L 94 48 L 110 60 L 340 60',
    immobilePath: 'M 0 62 L 82 62 L 98 52 L 118 62 L 340 62',
    photo: '/static/images/rural-connectivity.webp',
    factors: [
      { name: 'Deceleration spike', val: '2.8g brief shock', pts: '+14' },
      { name: 'Orientation shift', val: '18° recovered immediately', pts: '+0' },
      { name: 'Post-impact immobility', val: '3s pause — motion resumed', pts: '+5' },
      { name: 'Cancellation window', val: 'Rider tapped "I am OK"', pts: '-60' },
    ],
  },
};

const TRIAGE_STEPS = [
  { key: 'victims', q: 'How many probable victims are visible?', opts: ['1 victim', '2 victims', '3 or more'] },
  { key: 'conscious', q: 'Is the primary victim conscious and responding?', opts: ['Yes', 'No', 'Unknown'] },
  { key: 'bleeding', q: 'Is there visible severe bleeding?', opts: ['Yes', 'No', 'Unknown'] },
  { key: 'hazard', q: 'Are entrapment or fuel-leak hazards present?', opts: ['Yes', 'No', 'Unknown'] },
];

const MERGE_REPORTS = [
  { id: 'R1', src: 'Vehicle eCall (AIS-140)', meta: '6.4g · KM 40.50 · 09:14:02' },
  { id: 'R2', src: 'Phone CrashSense', meta: '78° tilt · KM 40.51 · 09:14:05' },
  { id: 'R3', src: 'Bystander Web (No-login)', meta: '2 victims · KM 40.58 · 09:14:19' },
];

export function Chapter01Detect() {
  const [sensorMode, setSensorMode] = useState('crash');
  const [triageIdx, setTriageIdx] = useState(0);
  const [triageAnswers, setTriageAnswers] = useState({});
  const [merged, setMerged] = useState(true);

  const sensor = SENSOR_MODES[sensorMode];
  const triageDone = triageIdx >= TRIAGE_STEPS.length;

  return (
    <section id="chapter-01" className="gg-section">
      <div className="gg-container" style={{ display: 'grid', gap: 'var(--space-10)' }}>
        <Reveal>
          <div style={{ borderBottom: '2px solid var(--color-deep-ocean)', paddingBottom: 14 }}>
            <div className="gg-mono" style={{ fontSize: '0.78rem', color: 'var(--color-rescue-teal-dark)', fontWeight: 700 }}>
              CHAPTER 01
            </div>
            <h2 className="gg-h2" style={{ margin: '4px 0 0' }}>
              Detect and understand.
            </h2>
          </div>
        </Reveal>

        {/* Feature 01 — CrashSense Sensor Laboratory */}
        <div id="feat-crashsense" style={{ scrollMarginTop: 92 }}>
          <div className="gg-grid-12" style={{ alignItems: 'start' }}>
            <div className="gg-col-5">
              <span className="gg-tag gg-tag--coral" style={{ marginBottom: 12 }}>
                <Activity size={13} /> 01 · CRASHSENSE
              </span>
              <h3 className="gg-h3">Detect the emergency before the delay begins.</h3>
              <p className="gg-body" style={{ marginBottom: 18 }}>
                CrashSense evaluates sudden deceleration, orientation shifts, post-impact
                immobility and corroborating signals into a transparent heuristic confidence score.
              </p>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
                <button
                  type="button"
                  className={`gg-btn gg-btn--sm ${sensorMode === 'crash' ? 'gg-btn--coral' : 'gg-btn--secondary'}`}
                  onClick={() => setSensorMode('crash')}
                >
                  Simulate 6.4g Crash
                </button>
                <button
                  type="button"
                  className={`gg-btn gg-btn--sm ${sensorMode === 'pothole' ? 'gg-btn--primary' : 'gg-btn--secondary'}`}
                  onClick={() => setSensorMode('pothole')}
                >
                  Simulate Pothole False Alert
                </button>
              </div>

              <div style={{ display: 'grid', gap: 8 }}>
                {sensor.factors.map((f) => (
                  <div
                    key={f.name}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: 'var(--surface-ivory)',
                      border: '1px solid var(--border-neutral)',
                      fontSize: '0.88rem',
                    }}
                  >
                    <span>
                      <strong>{f.name}:</strong> {f.val}
                    </span>
                    <span className="gg-mono" style={{ fontWeight: 700, color: f.pts.startsWith('-') ? '#A53B20' : '#226B62' }}>
                      {f.pts}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="gg-col-7">
              <div className="gg-panel" style={{ overflow: 'hidden', background: 'var(--surface-ivory)' }}>
                {/* Real Highway Environment Header */}
                <div style={{ position: 'relative', aspectRatio: '16 / 5.5', overflow: 'hidden', borderBottom: '1px solid var(--border-neutral)' }}>
                  <img
                    src={sensor.photo}
                    alt="Sunlit Indian highway corridor environment"
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(180deg, rgba(27,51,60,0.12) 0%, rgba(27,51,60,0.72) 100%)',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      left: 16,
                      right: 16,
                      bottom: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <span className={`gg-tag ${sensorMode === 'crash' ? 'gg-tag--coral' : 'gg-tag--teal'}`}>
                      {sensor.badge}
                    </span>
                    <span
                      className="gg-mono"
                      style={{
                        padding: '4px 10px',
                        borderRadius: 6,
                        background: 'rgba(255,255,255,0.95)',
                        fontWeight: 800,
                        fontSize: '0.96rem',
                        color: 'var(--color-deep-ocean)',
                      }}
                    >
                      Heuristic Score: {sensor.score} / 100
                    </span>
                  </div>
                </div>

                <div style={{ padding: '18px 22px' }}>
                  <div style={{ display: 'grid', gap: 10 }}>
                    {[
                      ['DECELERATION (g)', sensor.decelPath, sensorMode === 'crash' ? '#DA674A' : '#39998E'],
                      ['GYRO TILT (°)', sensor.tiltPath, '#2B4D59'],
                      ['IMMOBILITY DWELL (s)', sensor.immobilePath, '#9A4809'],
                    ].map(([lbl, d, strokeCol]) => (
                      <div key={lbl} style={{ background: '#FFFFFF', borderRadius: 10, padding: '8px 14px', border: '1px solid var(--border-neutral)' }}>
                        <div className="gg-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                          {lbl}
                        </div>
                        <svg viewBox="0 0 340 82" style={{ width: '100%', height: 56 }} aria-hidden="true">
                          <line x1="0" y1="42" x2="340" y2="42" stroke="#DCE5E2" strokeDasharray="4 4" />
                          <path d={d} fill="none" stroke={strokeCol} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    ))}
                  </div>

                  <div
                    className={`gg-tag ${sensorMode === 'crash' ? 'gg-tag--amber' : 'gg-tag--teal'}`}
                    style={{ width: '100%', justifyContent: 'center', marginTop: 14, padding: '8px 12px' }}
                  >
                    {sensorMode === 'crash' ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
                    {sensor.stateLabel}
                  </div>

                  <p style={{ margin: '10px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Disclosure: Heuristic simulation score only — not a calibrated probability. Ordinary
                    web browsers cannot reliably detect real crashes in the background.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Features 02 & 03 — Silent Triage + Incident Merge */}
        <div className="gg-grid-12" style={{ alignItems: 'start' }}>
          <div id="feat-triage" className="gg-col-5" style={{ scrollMarginTop: 92 }}>
            <span className="gg-tag gg-tag--gold" style={{ marginBottom: 10 }}>02 · SILENT TRIAGE</span>
            <h3 className="gg-h3">When every word is difficult, simplicity matters.</h3>
            <p className="gg-body" style={{ marginBottom: 18 }}>
              No login wall. One clear decision per screen with backward correction.
            </p>

            <div
              style={{
                maxWidth: 360,
                padding: 12,
                borderRadius: 28,
                background: 'var(--color-deep-ocean)',
                boxShadow: 'var(--shadow-md)',
              }}
            >
              <div
                style={{
                  background: '#FFFFFF',
                  borderRadius: 20,
                  padding: 20,
                  minHeight: 360,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    {triageIdx > 0 ? (
                      <button
                        type="button"
                        className="gg-btn gg-btn--secondary gg-btn--sm"
                        style={{ minHeight: 32, padding: '4px 10px' }}
                        onClick={() => setTriageIdx((i) => Math.max(0, i - 1))}
                      >
                        <ArrowLeft size={13} /> Back
                      </button>
                    ) : (
                      <span className="gg-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        NO-LOGIN WEB
                      </span>
                    )}
                    <span className="gg-tag gg-tag--gold">
                      {triageDone ? '4 / 4' : `${triageIdx + 1} / ${TRIAGE_STEPS.length}`}
                    </span>
                  </div>

                  <div style={{ height: 5, borderRadius: 99, background: 'var(--border-neutral)', overflow: 'hidden', marginBottom: 16 }}>
                    <div
                      style={{
                        width: `${((triageDone ? TRIAGE_STEPS.length : triageIdx + 1) / TRIAGE_STEPS.length) * 100}%`,
                        height: '100%',
                        background: 'var(--color-rescue-teal)',
                        transition: 'width 240ms ease',
                      }}
                    />
                  </div>

                  <AnimatePresence mode="wait">
                    {!triageDone ? (
                      <motion.div
                        key={triageIdx}
                        initial={{ opacity: 0, x: 14 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -14 }}
                        transition={{ duration: 0.2 }}
                      >
                        <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', margin: '0 0 14px', color: 'var(--color-deep-ocean)' }}>
                          {TRIAGE_STEPS[triageIdx].q}
                        </h4>
                        <div style={{ display: 'grid', gap: 8 }}>
                          {TRIAGE_STEPS[triageIdx].opts.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              className="gg-btn gg-btn--secondary"
                              style={{ justifyContent: 'space-between', width: '100%' }}
                              onClick={() => {
                                setTriageAnswers((prev) => ({ ...prev, [TRIAGE_STEPS[triageIdx].key]: opt }));
                                setTriageIdx((i) => i + 1);
                              }}
                            >
                              <span>{opt}</span>
                              {opt === 'Yes' && <AlertTriangle size={15} color="#A53B20" />}
                              {opt === 'No' && <CheckCircle2 size={15} color="#226B62" />}
                              {opt === 'Unknown' && <HelpCircle size={15} color="#5E7278" />}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div key="summary" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                        <div className="gg-tag gg-tag--teal" style={{ marginBottom: 10 }}>
                          <CheckCircle2 size={13} /> Observation Summary Ready
                        </div>
                        <div style={{ display: 'grid', gap: 6, marginBottom: 14 }}>
                          {TRIAGE_STEPS.map((st) => (
                            <div
                              key={st.key}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                padding: '7px 10px',
                                borderRadius: 6,
                                background: 'var(--surface-ivory)',
                                fontSize: '0.84rem',
                              }}
                            >
                              <span>{st.key.toUpperCase()}</span>
                              <strong>{triageAnswers[st.key] || 'Unknown'}</strong>
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          className="gg-btn gg-btn--primary"
                          style={{ width: '100%' }}
                          onClick={() => {
                            setTriageAnswers({});
                            setTriageIdx(0);
                          }}
                        >
                          Restart Demo
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div style={{ marginTop: 14, fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ShieldAlert size={13} /> Decision support only — not autonomous medical diagnosis.
                </div>
              </div>
            </div>
          </div>

          <div id="feat-merge" className="gg-col-7" style={{ scrollMarginTop: 92 }}>
            <span className="gg-tag gg-tag--teal" style={{ marginBottom: 10 }}>
              <GitMerge size={13} /> 03 · INCIDENT MERGE
            </span>
            <h3 className="gg-h3">Multiple reports. One coordinated response.</h3>
            <p className="gg-body" style={{ marginBottom: 18 }}>
              Matching signals within 400 metres and 5 minutes converge into one shared incident
              while preserving every original source and timestamp for dispatcher review.
            </p>

            <div className="gg-panel" style={{ overflow: 'hidden', background: 'var(--surface-ivory)' }}>
              <div style={{ aspectRatio: '16 / 5.5', overflow: 'hidden', borderBottom: '1px solid var(--border-neutral)' }}>
                <img
                  src="/static/images/command-centre.webp"
                  alt="112 emergency control room operators merging multi-source incident calls"
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              <div style={{ padding: 22 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                  <span className="gg-mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    MATCH RATIONALE: ΔDIST &le; 80m · ΔTIME 17s · SAME CORRIDOR
                  </span>
                  <button type="button" className="gg-btn gg-btn--primary gg-btn--sm" onClick={() => setMerged((m) => !m)}>
                    <GitMerge size={14} />
                    {merged ? 'Split Into Separate Reports' : 'Merge Matching Signals'}
                  </button>
                </div>

                <div
                  style={{
                    minHeight: 210,
                    background: '#FFFFFF',
                    borderRadius: 14,
                    border: '1px solid var(--border-neutral)',
                    padding: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: 10,
                  }}
                >
                  {!merged ? (
                    <div style={{ display: 'grid', gap: 10 }}>
                      {MERGE_REPORTS.map((r) => (
                        <motion.div
                          layout
                          key={r.id}
                          style={{
                            padding: '12px 16px',
                            borderRadius: 10,
                            background: 'var(--surface-soft-coral)',
                            border: '1px solid #EEC0B3',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 8,
                          }}
                        >
                          <strong style={{ color: 'var(--color-deep-ocean)' }}>{r.src}</strong>
                          <span className="gg-mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{r.meta}</span>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <motion.div
                      layout
                      style={{
                        padding: 18,
                        borderRadius: 12,
                        border: '2px solid var(--color-rescue-teal)',
                        background: 'var(--surface-pale-teal)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                        <div>
                          <div className="gg-mono" style={{ fontSize: '0.72rem', color: 'var(--color-rescue-teal-dark)', fontWeight: 700 }}>
                            CONVERGED INCIDENT · ALL SOURCES PRESERVED
                          </div>
                          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.22rem', color: 'var(--color-deep-ocean)' }}>
                            GG-2041 · NH-48 KM 40.5 (96% Verified)
                          </div>
                        </div>
                        <span className="gg-tag gg-tag--teal">3 Sources Linked</span>
                      </div>

                      <div style={{ display: 'grid', gap: 8 }}>
                        {MERGE_REPORTS.map((r) => (
                          <div
                            key={r.id}
                            style={{
                              padding: '8px 12px',
                              borderRadius: 8,
                              background: '#FFFFFF',
                              border: '1px solid #BFD8D1',
                              display: 'flex',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: 8,
                              fontSize: '0.84rem',
                            }}
                          >
                            <strong>{r.src}</strong>
                            <span className="gg-mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{r.meta}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
