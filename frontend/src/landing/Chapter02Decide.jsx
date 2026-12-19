import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { AlertTriangle, CheckCircle2, Clock, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { Reveal } from '../components/motion/Reveal';

const TWIN_ROLES = [
  { id: 'victim', label: 'Victim', x: 74, y: 58, permitted: 'Voice check & calm status only', state: 'Awaiting voice reply · Consent timer active' },
  { id: 'bystander', label: 'Bystander', x: 74, y: 196, permitted: 'Scene hazard & victim count only (No medical records)', state: 'Reported 2 probable victims · Severe bleeding' },
  { id: 'dispatcher', label: 'Dispatcher', x: 230, y: 36, permitted: 'Full coordination & override authority', state: 'Confirmed ALS-104 & Hospital B with audit ID' },
  { id: 'responder', label: 'Responder', x: 386, y: 58, permitted: 'Scene navigation & hazard cues', state: 'RESP-07 arrived in 4 min · Scene bleed control' },
  { id: 'ambulance', label: 'Ambulance', x: 386, y: 146, permitted: 'Destination, route & pre-arrival handover', state: 'ALS-104 transporting via Moving Green Corridor' },
  { id: 'hospital', label: 'Hospital B', x: 386, y: 226, permitted: 'ETA, vitals, allergies & bay readiness', state: 'Bay 2 & Neuro team prepared · Accepted' },
  { id: 'traffic', label: 'Traffic Auth.', x: 230, y: 244, permitted: 'Scoped corridor segment & ETA only (No patient info)', state: 'J2 & J3 corridor prioritised ahead' },
];

const INITIAL_READINESS = [
  { key: 'trauma', label: 'Trauma Bay', value: 'Bay 2 Ready', status: 'READY', ttl: 40 },
  { key: 'icu', label: 'Trauma ICU', value: '3 Beds Open', status: 'READY', ttl: 40 },
  { key: 'neuro', label: 'Neurosurgery Specialist', value: 'In-House On Call', status: 'READY', ttl: 24 },
  { key: 'ct', label: '24x7 CT Scanner', value: 'CT-1 Available', status: 'READY', ttl: 40 },
];

export function Chapter02Decide() {
  const [suspectedHeadTrauma, setSuspectedHeadTrauma] = useState(true);
  const [hospANeuroReady, setHospANeuroReady] = useState(false);
  const [hospBPrepDelay, setHospBPrepDelay] = useState(3);
  const [hospCPrepDelay, setHospCPrepDelay] = useState(15);
  const [hospBStale, setHospBStale] = useState(false);
  const [rankings, setRankings] = useState([]);

  const [selectedRole, setSelectedRole] = useState('dispatcher');
  const [readiness, setReadiness] = useState(INITIAL_READINESS);

  useEffect(() => {
    let active = true;
    api
      .simulateHospitalRank({
        suspected_head_trauma: suspectedHeadTrauma,
        hosp_a_neuro_ready: hospANeuroReady,
        hosp_b_prep_delay_min: hospBPrepDelay,
        hosp_c_prep_delay_min: hospCPrepDelay,
        hosp_b_stale: hospBStale,
      })
      .then((res) => {
        if (active && res.rankings) setRankings(res.rankings);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [suspectedHeadTrauma, hospANeuroReady, hospBPrepDelay, hospCPrepDelay, hospBStale]);

  useEffect(() => {
    const id = setInterval(() => {
      setReadiness((prev) =>
        prev.map((item) => {
          if (item.status === 'UNKNOWN' || item.ttl <= 1) {
            return { ...item, ttl: 0, status: 'UNKNOWN', value: 'Confirmation required' };
          }
          return { ...item, ttl: item.ttl - 1 };
        })
      );
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const rec = rankings.find((h) => h.recommended && h.eligible && h.stale_fields.length === 0);
  const needsEscalation = rankings.length > 0 && !rec;
  const activeRole = TWIN_ROLES.find((r) => r.id === selectedRole) || TWIN_ROLES[2];
  const hasUnknown = readiness.some((r) => r.status === 'UNKNOWN');

  return (
    <section id="chapter-02" className="gg-section gg-section--ivory">
      <div className="gg-container" style={{ display: 'grid', gap: 'var(--space-10)' }}>
        <Reveal>
          <div style={{ borderBottom: '2px solid var(--color-deep-ocean)', paddingBottom: 14 }}>
            <div className="gg-mono" style={{ fontSize: '0.78rem', color: 'var(--color-rescue-teal-dark)', fontWeight: 700 }}>
              CHAPTER 02
            </div>
            <h2 className="gg-h2" style={{ margin: '4px 0 0' }}>
              Decide and coordinate.
            </h2>
          </div>
        </Reveal>

        {/* Feature 04 — Full-Width Aerial Geospatial NH-48 Right Hospital Engine */}
        <div id="feat-hospital" style={{ scrollMarginTop: 92 }}>
          <div style={{ maxWidth: 820, marginBottom: 'var(--space-5)' }}>
            <span className="gg-tag gg-tag--teal" style={{ marginBottom: 10 }}>04 · RIGHT HOSPITAL ENGINE</span>
            <h3 className="gg-h2" style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.8rem)' }}>
              The nearest hospital isn&apos;t always the right hospital.
            </h3>
            <p className="gg-lead" style={{ marginBottom: 0 }}>
              Live recalculation powered by GoldenGrid&apos;s deterministic engine along a simulated
              NH-48 multi-lane highway corridor. Adjust readiness, clinical requirements and prep delays below.
            </p>
          </div>

          <div className="gg-panel" style={{ padding: 'clamp(18px, 3vw, 30px)' }}>
            <div className="gg-grid-12" style={{ alignItems: 'start' }}>
              {/* Left 7 cols: Photorealistic Aerial Terrain + Realistic Divided Asphalt NH-48 Highway */}
              <div className="gg-col-7" style={{ display: 'grid', gap: 16 }}>
                <div
                  style={{
                    position: 'relative',
                    borderRadius: 14,
                    overflow: 'hidden',
                    border: '1px solid var(--border-strong)',
                    background: '#DCE8E2',
                  }}
                >
                  {/* Real Aerial Countryside & Highway Texture */}
                  <img
                    src="/static/images/rural-connectivity.webp"
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      opacity: 0.42,
                    }}
                  />
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(135deg, rgba(250,249,245,0.62) 0%, rgba(234,243,240,0.48) 100%)',
                    }}
                  />

                  <svg
                    viewBox="0 0 580 310"
                    role="img"
                    aria-label="Realistic NH-48 aerial corridor map comparing routes to Hospital A, Hospital B and Hospital C"
                    style={{ position: 'relative', zIndex: 2, width: '100%', height: 'auto', display: 'block' }}
                  >
                    {/* Natural River / Canal Band Crossing Corridor */}
                    <path d="M 165 0 Q 210 140 175 310" fill="none" stroke="#8AC2C0" strokeWidth="16" opacity="0.55" />
                    <path d="M 165 0 Q 210 140 175 310" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.4" />

                    {/* Secondary Feeder Road to Hospital A (2-lane rural road) */}
                    <path d="M 188 188 Q 222 232 272 246" fill="none" stroke="#8A9B96" strokeWidth="14" strokeLinecap="round" />
                    <path d="M 188 188 Q 222 232 272 246" fill="none" stroke="#4D5E64" strokeWidth="10" strokeLinecap="round" />
                    <path d="M 188 188 Q 222 232 272 246" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeDasharray="5 5" opacity="0.8" />

                    {/* District Arterial Road to Hospital C */}
                    <path d="M 310 146 Q 345 190 392 200" fill="none" stroke="#8A9B96" strokeWidth="14" strokeLinecap="round" />
                    <path d="M 310 146 Q 345 190 392 200" fill="none" stroke="#4D5E64" strokeWidth="10" strokeLinecap="round" />
                    <path d="M 310 146 Q 345 190 392 200" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeDasharray="5 5" opacity="0.8" />

                    {/* Main Divided 4-Lane NH-48 Asphalt Highway */}
                    <path d="M 22 234 Q 170 192 310 146 T 558 64" fill="none" stroke="#A6B7B1" strokeWidth="36" strokeLinecap="round" />
                    <path d="M 22 234 Q 170 192 310 146 T 558 64" fill="none" stroke="#2F3F45" strokeWidth="28" strokeLinecap="round" />
                    {/* Outer road edge lines */}
                    <path d="M 22 234 Q 170 192 310 146 T 558 64" fill="none" stroke="#FFFFFF" strokeWidth="25" strokeOpacity="0.16" strokeLinecap="round" />
                    {/* Central highway median */}
                    <path d="M 22 234 Q 170 192 310 146 T 558 64" fill="none" stroke="#E3B65B" strokeWidth="2.8" strokeLinecap="round" />
                    {/* Dashed lane markers */}
                    <path d="M 22 227 Q 170 185 310 139 T 558 57" fill="none" stroke="#FFFFFF" strokeWidth="1.1" strokeDasharray="9 8" opacity="0.7" />
                    <path d="M 22 241 Q 170 199 310 153 T 558 71" fill="none" stroke="#FFFFFF" strokeWidth="1.1" strokeDasharray="9 8" opacity="0.7" />

                    {/* Bridge Deck Over River */}
                    <rect x="171" y="176" width="26" height="30" rx="3" transform="rotate(-17 184 191)" fill="none" stroke="#DCE5E2" strokeWidth="2.5" />

                    {/* Active Dynamic Guidance Overlay */}
                    {rec?.hospital_id === 'HOSP-1' && (
                      <path d="M 86 216 Q 140 202 188 188 Q 222 232 272 246" fill="none" stroke="#39998E" strokeWidth="5" strokeLinecap="round" />
                    )}
                    {rec?.hospital_id === 'HOSP-3' && (
                      <path d="M 86 216 Q 200 182 310 146 Q 345 190 392 200" fill="none" stroke="#39998E" strokeWidth="5" strokeLinecap="round" />
                    )}
                    {rec?.hospital_id === 'HOSP-2' && (
                      <path d="M 86 216 Q 210 178 310 146 T 492 84" fill="none" stroke="#39998E" strokeWidth="5.5" strokeLinecap="round" />
                    )}

                    {/* Incompatible Route Warning Dash to Hospital A */}
                    {rec?.hospital_id !== 'HOSP-1' && (
                      <path d="M 188 188 Q 222 232 272 246" fill="none" stroke="#DA674A" strokeWidth="2.4" strokeDasharray="5 4" />
                    )}

                    {/* Highway KM Milestones */}
                    <rect x="34" y="256" width="110" height="22" rx="5" fill="#2B4D59" />
                    <text x="89" y="270.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono" fill="#FFDC7C">
                      NH-48 KM 40.5
                    </text>

                    {/* Crash Site Marker */}
                    <circle cx="86" cy="216" r="16" fill="#DA674A" className="gg-pulse-ring" />
                    <circle cx="86" cy="216" r="7.5" fill="#DA674A" stroke="#FFFFFF" strokeWidth="2.5" />

                    {/* Top-Down Ambulance on Highway */}
                    <g transform="translate(136, 202) rotate(-17)">
                      <rect x="-15" y="-9" width="30" height="18" rx="4" fill="#FFFFFF" stroke="#2B4D59" strokeWidth="1.8" />
                      <rect x="-13" y="-7" width="10" height="14" rx="2" fill="#FFDC7C" />
                      <rect x="7" y="-5" width="5" height="10" rx="1" fill="#2B4D59" />
                    </g>

                    {/* Hospital A Campus */}
                    <g>
                      <rect x="258" y="232" width="30" height="30" rx="7" fill={rec?.hospital_id === 'HOSP-1' ? '#226B62' : '#FFFFFF'} stroke="#DA674A" strokeWidth="2.2" />
                      <text x="273" y="252" textAnchor="middle" fontSize="13" fontWeight="800" fill={rec?.hospital_id === 'HOSP-1' ? '#FFFFFF' : '#A53B20'}>A</text>
                      <rect x="212" y="268" width="136" height="20" rx="5" fill="rgba(255,255,255,0.94)" stroke="#EEC0B3" />
                      <text x="280" y="281.5" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fontWeight="700" fill="#A53B20">
                        Hosp A · 8m {!hospANeuroReady ? '(No Neuro)' : '(Neuro OK)'}
                      </text>
                    </g>

                    {/* Hospital C Campus */}
                    <g>
                      <rect x="378" y="185" width="30" height="30" rx="7" fill={rec?.hospital_id === 'HOSP-3' ? '#226B62' : '#FFFFFF'} stroke="#2B4D59" strokeWidth="2.2" />
                      <text x="393" y="205" textAnchor="middle" fontSize="13" fontWeight="800" fill={rec?.hospital_id === 'HOSP-3' ? '#FFFFFF' : '#2B4D59'}>C</text>
                      <rect x="326" y="220" width="144" height="20" rx="5" fill="rgba(255,255,255,0.94)" stroke="#DCE5E2" />
                      <text x="398" y="233.5" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fontWeight="700" fill="#2B4D59">
                        Hosp C · 11m + {hospCPrepDelay}m prep
                      </text>
                    </g>

                    {/* Hospital B Apex Campus */}
                    <g>
                      <rect x="476" y="68" width="34" height="34" rx="8" fill={rec?.hospital_id === 'HOSP-2' ? '#226B62' : hospBStale ? '#FFF3E8' : '#FFFFFF'} stroke={hospBStale ? '#9A4809' : '#226B62'} strokeWidth="2.4" />
                      <text x="493" y="90" textAnchor="middle" fontSize="14" fontWeight="800" fill={rec?.hospital_id === 'HOSP-2' ? '#FFDC7C' : '#2B4D59'}>B</text>
                      <rect x="376" y="34" width="186" height="22" rx="6" fill="rgba(255,255,255,0.95)" stroke={hospBStale ? '#F4C8A0' : '#39998E'} />
                      <text x="469" y="48.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono" fill={hospBStale ? '#9A4809' : '#226B62'}>
                        {hospBStale ? 'Hosp B · STALE (UNKNOWN)' : `Hosp B · 14m + ${hospBPrepDelay}m prep`}
                      </text>
                    </g>
                  </svg>
                </div>

                {/* Controls */}
                <div style={{ padding: 16, borderRadius: 12, background: 'var(--surface-ivory)', border: '1px solid var(--border-neutral)', display: 'grid', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.9rem' }}>
                    <SlidersHorizontal size={15} color="#226B62" /> Interactive Scenario Parameters
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 8, background: '#FFFFFF', border: '1px solid var(--border-neutral)', fontSize: '0.85rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={suspectedHeadTrauma} onChange={(e) => setSuspectedHeadTrauma(e.target.checked)} />
                      Suspected Head Trauma
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 8, background: '#FFFFFF', border: '1px solid var(--border-neutral)', fontSize: '0.85rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={hospANeuroReady} onChange={(e) => setHospANeuroReady(e.target.checked)} />
                      Hospital A Neuro Ready
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 8, background: '#FFFFFF', border: '1px solid var(--border-neutral)', fontSize: '0.85rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={hospBStale} onChange={(e) => setHospBStale(e.target.checked)} />
                      Expire Hospital B Heartbeat
                    </label>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <label style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Hosp B Prep Delay: <strong className="gg-mono">{hospBPrepDelay} min</strong>
                      <input type="range" min="1" max="18" value={hospBPrepDelay} onChange={(e) => setHospBPrepDelay(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--color-rescue-teal-dark)' }} />
                    </label>
                    <label style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Hosp C Prep Delay: <strong className="gg-mono">{hospCPrepDelay} min</strong>
                      <input type="range" min="2" max="24" value={hospCPrepDelay} onChange={(e) => setHospCPrepDelay(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--color-rescue-teal-dark)' }} />
                    </label>
                  </div>
                </div>
              </div>

              {/* Right 5 cols: Deterministic Ranked Outcomes */}
              <div className="gg-col-5" style={{ display: 'grid', gap: 12 }}>
                {needsEscalation && (
                  <div
                    role="status"
                    style={{
                      padding: 14,
                      borderRadius: 10,
                      background: 'var(--surface-soft-amber)',
                      border: '1px solid #F4C8A0',
                      color: 'var(--color-warm-amber-dark)',
                      fontWeight: 600,
                      fontSize: '0.88rem',
                    }}
                  >
                    <AlertTriangle size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                    Human Escalation Required: No verified compatible destination currently confirmed — dispatcher must manually confirm Hospital B readiness or direct stabilisation.
                  </div>
                )}

                {rankings.map((h, idx) => {
                  const isStale = h.stale_fields && h.stale_fields.length > 0;
                  const isRec = h.recommended && h.eligible && !isStale;
                  return (
                    <div
                      key={h.hospital_id}
                      style={{
                        padding: 16,
                        borderRadius: 12,
                        border: isRec ? '2px solid var(--color-rescue-teal)' : '1px solid var(--border-neutral)',
                        background: isRec ? '#FFFFFF' : 'var(--surface-ivory)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <div>
                          <div className="gg-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            RANK #{idx + 1} · {h.tier}
                          </div>
                          <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.04rem', color: 'var(--color-deep-ocean)' }}>
                            {h.hospital_name}
                          </strong>
                        </div>
                        <span className={`gg-tag ${isRec ? 'gg-tag--teal' : isStale ? 'gg-tag--amber' : !h.eligible ? 'gg-tag--coral' : 'gg-tag--neutral'}`}>
                          {isRec ? 'RECOMMENDED' : isStale ? 'STALE / UNKNOWN' : !h.eligible ? 'INCOMPATIBLE' : 'ALTERNATIVE'}
                        </span>
                      </div>

                      <div className="gg-mono" style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
                        {h.total_treatment_delay_min} min total care time (0–60m scale)
                      </div>

                      <div style={{ height: 8, borderRadius: 99, background: '#DCE5E2', overflow: 'hidden', display: 'flex', marginBottom: 8 }}>
                        <div style={{ width: `${Math.min(100, (h.travel_time_min / 60) * 100)}%`, background: '#2B4D59' }} title="Travel time" />
                        <div style={{ width: `${Math.min(100, (h.acceptance_delay_min / 60) * 100)}%`, background: '#39998E' }} title="Prep delay" />
                        {h.transfer_risk_penalty_min > 0 && (
                          <div style={{ width: `${Math.min(100, (h.transfer_risk_penalty_min / 60) * 100)}%`, background: '#DA674A' }} title="Transfer risk" />
                        )}
                        {h.stale_uncertainty_penalty_min > 0 && (
                          <div style={{ width: `${Math.min(100, (h.stale_uncertainty_penalty_min / 60) * 100)}%`, background: '#FFAA67' }} title="Stale penalty" />
                        )}
                      </div>

                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        {h.reasons[0]}
                      </div>
                    </div>
                  );
                })}

                <div className="gg-synthetic-note">
                  <ShieldCheck size={15} color="#226B62" />
                  <span>All hospital capacities &amp; times are synthetic; human confirmation is mandatory in ops.</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Features 05 & 06 — Digital Twin Ecosystem + Hospital Readiness Heartbeat */}
        <div className="gg-grid-12" style={{ alignItems: 'start' }}>
          <div id="feat-twin" className="gg-col-6" style={{ scrollMarginTop: 92 }}>
            <span className="gg-tag gg-tag--teal" style={{ marginBottom: 10 }}>05 · GOLDEN HOUR DIGITAL TWIN</span>
            <h3 className="gg-h3">One incident. One source of operational truth.</h3>
            <p className="gg-body" style={{ marginBottom: 16 }}>
              Select any stakeholder node to inspect its scoped permissions and live timeline contribution.
            </p>

            <div className="gg-panel" style={{ overflow: 'hidden' }}>
              <div style={{ position: 'relative', background: '#FFFFFF' }}>
                <img
                  src="/static/images/dispatch-centre.webp"
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.14 }}
                />
                <svg viewBox="0 0 460 272" style={{ position: 'relative', zIndex: 2, width: '100%', height: 'auto', display: 'block' }}>
                  {TWIN_ROLES.map((n) => {
                    const sel = n.id === selectedRole;
                    return (
                      <line
                        key={n.id}
                        x1="230"
                        y1="142"
                        x2={n.x}
                        y2={n.y}
                        stroke={sel ? '#226B62' : '#39998E'}
                        strokeWidth={sel ? '3' : '1.6'}
                        strokeDasharray={sel ? '0' : '4 3'}
                      />
                    );
                  })}
                  <circle cx="230" cy="142" r="44" fill="#2B4D59" stroke="#FFDC7C" strokeWidth="3" />
                  <text x="230" y="138" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#FFFFFF">GG-2041</text>
                  <text x="230" y="153" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono" fill="#FFDC7C">Shared Twin</text>

                  {TWIN_ROLES.map((n) => {
                    const sel = n.id === selectedRole;
                    return (
                      <g key={n.id} onClick={() => setSelectedRole(n.id)} style={{ cursor: 'pointer' }}>
                        <rect
                          x={n.x - 50}
                          y={n.y - 16}
                          width="100"
                          height="32"
                          rx="8"
                          fill={sel ? '#FFDC7C' : '#FFFFFF'}
                          stroke={sel ? '#2B4D59' : '#39998E'}
                          strokeWidth={sel ? '2' : '1.4'}
                        />
                        <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#2B4D59">
                          {n.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div style={{ padding: 16, borderTop: '1px solid var(--border-neutral)', background: 'var(--surface-pale-teal)' }}>
                <div className="gg-mono" style={{ fontSize: '0.72rem', color: 'var(--color-rescue-teal-dark)', fontWeight: 700 }}>
                  ROLE-SCOPED VIEW · {activeRole.label.toUpperCase()}
                </div>
                <div style={{ fontWeight: 700, color: 'var(--color-deep-ocean)', marginTop: 4 }}>{activeRole.state}</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  Permitted scope: {activeRole.permitted}
                </div>
              </div>
            </div>
          </div>

          <div id="feat-readiness" className="gg-col-6" style={{ scrollMarginTop: 92 }}>
            <span className="gg-tag gg-tag--amber" style={{ marginBottom: 10 }}>06 · HOSPITAL READINESS HEARTBEAT</span>
            <h3 className="gg-h3">Availability is only useful when it&apos;s current.</h3>
            <p className="gg-body" style={{ marginBottom: 16 }}>
              Every capability expires automatically. Stale data turns Unknown and blocks unsafe routing.
            </p>

            <div className="gg-panel" style={{ overflow: 'hidden' }}>
              <div style={{ aspectRatio: '16 / 8', overflow: 'hidden', borderBottom: '1px solid var(--border-neutral)' }}>
                <img
                  src="/static/images/trauma-capability.webp"
                  alt="Indian hospital emergency and trauma care team preparing monitoring equipment"
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              <div style={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                  <span className={`gg-tag ${hasUnknown ? 'gg-tag--amber' : 'gg-tag--teal'}`}>
                    {hasUnknown ? <AlertTriangle size={13} /> : <CheckCircle2 size={13} />}
                    {hasUnknown ? 'CONFIRMATION REQUIRED' : 'HEARTBEAT VERIFIED'}
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="gg-btn gg-btn--coral gg-btn--sm"
                      onClick={() =>
                        setReadiness((prev) =>
                          prev.map((item) =>
                            item.key === 'neuro' || item.key === 'icu'
                              ? { ...item, ttl: 0, status: 'UNKNOWN', value: 'Expired -> Unknown' }
                              : item
                          )
                        )
                      }
                    >
                      Simulate Expiry
                    </button>
                    <button
                      type="button"
                      className="gg-btn gg-btn--primary gg-btn--sm"
                      onClick={() => setReadiness(INITIAL_READINESS)}
                    >
                      Confirm Readiness
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {readiness.map((item) => {
                    const isUnk = item.status === 'UNKNOWN';
                    return (
                      <div
                        key={item.key}
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          border: `1px solid ${isUnk ? '#F4C8A0' : '#BFD8D1'}`,
                          background: isUnk ? 'var(--surface-soft-amber)' : 'var(--surface-ivory)',
                        }}
                      >
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{item.label}</div>
                        <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--color-deep-ocean)', margin: '2px 0 6px' }}>
                          {item.value}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className={`gg-tag ${isUnk ? 'gg-tag--amber' : 'gg-tag--teal'}`}>{item.status}</span>
                          <span className="gg-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            <Clock size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                            {isUnk ? 'EXPIRED' : `${item.ttl}s`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
