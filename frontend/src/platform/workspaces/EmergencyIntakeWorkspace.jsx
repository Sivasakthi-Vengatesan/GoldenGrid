import React, { useState } from 'react';
import { PhoneCall, CheckCircle2, Globe, Smartphone, ArrowLeft, AlertTriangle } from 'lucide-react';

const I18N = {
  EN: {
    heading: 'Do you need emergency assistance?',
    sub: 'Simulated SOS prototype. In a real emergency, dial 112 immediately.',
    requestBtn: 'Request emergency assistance',
    safeBtn: "I'm safe",
    detectedTitle: 'Simulated crash signal detected',
    countdownLabel: 'Auto-escalation timer remaining:',
    confirmedMsg: 'Simulated assistance request confirmed and routed to Command Centre.',
    safeMsg: 'Alert marked safe / false alarm.',
    reportHeading: 'Report an emergency',
    steps: ['Location', 'People', 'Conditions', 'Details', 'Review'],
    locPrompt: 'Confirm incident highway location (NH-48 KM marker)',
    peoplePrompt: 'How many people appear to be involved?',
    condPrompt: 'Observable scene conditions (select only what you see)',
    notesPrompt: 'Optional additional information',
    notesPlaceholder: 'Describe landmark or road obstruction (optional)...',
    submitBtn: 'Submit emergency report',
    linkedMsg: 'Your report has been linked to an existing emergency.',
    next: 'Next',
    back: 'Back',
    unknown: 'Unknown / Not sure',
    condLabels: {
      unconscious: 'Person appears unresponsive',
      bleeding: 'Visible severe bleeding',
      entrapment: 'Vehicle entrapment visible',
      fire: 'Smoke, fire or fuel leak',
    },
  },
  HI: {
    heading: 'क्या आपको आपातकालीन सहायता चाहिए?',
    sub: 'सिमुलेटेड SOS प्रोटोटाइप। वास्तविक आपातकाल में तुरंत 112 डायल करें।',
    requestBtn: 'आपातकालीन सहायता का अनुरोध करें',
    safeBtn: 'मैं सुरक्षित हूँ',
    detectedTitle: 'सिमुलेटेड दुर्घटना संकेत मिला',
    countdownLabel: 'स्वतः अलर्ट शेष समय:',
    confirmedMsg: 'सिमुलेटेड सहायता अनुरोध कमांड सेंटर को भेज दिया गया है।',
    safeMsg: 'अलर्ट सुरक्षित / गलत अलार्म के रूप में बंद किया गया।',
    reportHeading: 'आपातकाल की रिपोर्ट करें',
    steps: ['स्थान', 'व्यक्ति', 'स्थिति', 'विवरण', 'समीक्षा'],
    locPrompt: 'राजमार्ग स्थान की पुष्टि करें (NH-48 किमी)',
    peoplePrompt: 'कितने लोग शामिल दिखाई दे रहे हैं?',
    condPrompt: 'दिखाई देने वाली स्थिति (केवल जो दिख रहा है चुनें)',
    notesPrompt: 'अतिरिक्त जानकारी (वैकल्पिक)',
    notesPlaceholder: 'सड़क या आसपास की पहचान लिखें (वैकल्पिक)...',
    submitBtn: 'आपातकालीन रिपोर्ट भेजें',
    linkedMsg: 'आपकी रिपोर्ट एक मौजूदा आपातकालीन घटना से जोड़ दी गई है।',
    next: 'आगे',
    back: 'पीछे',
    unknown: 'स्पष्ट नहीं / अज्ञात',
    condLabels: {
      unconscious: 'व्यक्ति अचेत दिखाई दे रहा है',
      bleeding: 'गंभीर रक्तस्राव दिखाई दे रहा है',
      entrapment: 'वाहन में फँसाव दिखाई दे रहा है',
      fire: 'धुआँ, आग या ईंधन रिसाव',
    },
  },
  TA: {
    heading: 'உங்களுக்கு அவசர உதவி தேவையா?',
    sub: 'மாதிரி SOS அமைப்பு. உண்மையான அவசரத்தில் உடனே 112 அழைக்கவும்.',
    requestBtn: 'அவசர உதவி கோரவும்',
    safeBtn: 'நான் பாதுகாப்பாக இருக்கிறேன்',
    detectedTitle: 'மாதிரி விபத்து சமிக்ஞை கண்டறியப்பட்டது',
    countdownLabel: 'தானியங்கி எச்சரிக்கை மீதி நேரம்:',
    confirmedMsg: 'மாதிரி அவசர உதவி கோரிக்கை கட்டுப்பாட்டு மையத்திற்கு அனுப்பப்பட்டது.',
    safeMsg: 'எச்சரிக்கை பாதுகாப்பானது என ரத்து செய்யப்பட்டது.',
    reportHeading: 'அவசர நிகழ்வை புகாரளிக்கவும்',
    steps: ['இடம்', 'நபர்கள்', 'நிலை', 'விபரம்', 'சரிபார்ப்பு'],
    locPrompt: 'நெடுஞ்சாலை இடத்தை உறுதிப்படுத்தவும் (NH-48 கி.மீ)',
    peoplePrompt: 'எத்தனை பேர் பாதிக்கப்பட்டுள்ளதாக தெரிகிறது?',
    condPrompt: 'நேரில் தெரியும் சூழல் (கண்ணால் காண்பதை மட்டும் தேர்வு செய்யவும்)',
    notesPrompt: 'கூடுதல் தகவல் (விருப்பம்)',
    notesPlaceholder: 'அடையாளம் அல்லது சாலை தடை விபரம் (விருப்பம்)...',
    submitBtn: 'அவசர புகாரை சமர்ப்பிக்கவும்',
    linkedMsg: 'உங்கள் புகார் ஏற்கனவே உள்ள அவசர நிகழ்வுடன் இணைக்கப்பட்டுள்ளது.',
    next: 'அடுத்து',
    back: 'பின்னால்',
    unknown: 'தெரியவில்லை',
    condLabels: {
      unconscious: 'நபர் பதிலளிக்காத நிலையில் உள்ளார்',
      bleeding: 'அதிக இரத்தப்போக்கு தெரிகிறது',
      entrapment: 'வாகனத்தில் சிக்கிய நிலை',
      fire: 'புகை, தீ அல்லது எரிபொருள் கசிவு',
    },
  },
};

function IntakeCore({ state, busy, onAction, api, mobileStandalone = false, onExit }) {
  const [lang, setLang] = useState('EN');
  const [mode, setMode] = useState('victim'); // victim | bystander
  const [step, setStep] = useState(0);
  const [kmMarker, setKmMarker] = useState(40.6);
  const [peopleCount, setPeopleCount] = useState(1);
  // Never preselect severe symptoms!
  const [unconscious, setUnconscious] = useState(null);
  const [bleeding, setBleeding] = useState(null);
  const [entrapment, setEntrapment] = useState(null);
  const [fireHazard, setFireHazard] = useState(null);
  const [notes, setNotes] = useState('');
  const [submitResult, setSubmitResult] = useState(null);

  const t = I18N[lang];
  const incident = state?.incident;
  const hasSimulatedDetection = Boolean(incident && incident.status !== 'CLOSED' && incident.status !== 'FALSE_ALERT');

  const handleVictimAssist = async () => {
    if (hasSimulatedDetection) {
      await onAction(() => api.verifyVoice('NEED_HELP'));
    } else {
      await onAction(() => api.triggerCrash({ scenario: 'highway_crash', km_marker: 40.5, source_type: 'VICTIM_SOS' }));
    }
    setSubmitResult(t.confirmedMsg);
  };

  const handleVictimSafe = async () => {
    if (hasSimulatedDetection) {
      await onAction(() => api.verifyVoice('CANCEL_OK'));
    }
    setSubmitResult(t.safeMsg);
  };

  const handleBystanderSubmit = async () => {
    const res = await onAction(() =>
      api.bystanderReport({
        km_marker: Number(kmMarker),
        victim_count: peopleCount,
        conscious: unconscious === null ? null : !unconscious,
        severe_bleeding: bleeding,
        entrapment,
        fire_hazard: fireHazard,
        notes: notes.trim(),
        reporter_channel: 'BYSTANDER_WEB',
      })
    );
    const linked = Boolean(res?.last_merge_event);
    setSubmitResult(linked ? t.linkedMsg : t.confirmedMsg);
    setStep(0);
  };

  return (
    <div style={{ maxWidth: mobileStandalone ? 480 : 880, margin: '0 auto' }}>
      {/* Language & Mode Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div style={{ display: 'inline-flex', gap: 6 }}>
          {mobileStandalone && onExit && (
            <button type="button" className="gg-btn gg-btn--secondary gg-btn--sm" onClick={onExit}>
              <ArrowLeft size={14} /> Ops
            </button>
          )}
          <button
            type="button"
            className={`gg-btn gg-btn--sm ${mode === 'victim' ? 'gg-btn--primary' : 'gg-btn--secondary'}`}
            onClick={() => {
              setMode('victim');
              setSubmitResult(null);
            }}
          >
            Victim
          </button>
          <button
            type="button"
            className={`gg-btn gg-btn--sm ${mode === 'bystander' ? 'gg-btn--primary' : 'gg-btn--secondary'}`}
            onClick={() => {
              setMode('bystander');
              setSubmitResult(null);
            }}
          >
            Bystander
          </button>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} role="group" aria-label="Language selection">
          <Globe size={15} color="#536B75" />
          {['EN', 'HI', 'TA'].map((code) => (
            <button
              key={code}
              type="button"
              className={`gg-btn gg-btn--sm ${lang === code ? 'gg-btn--gold' : 'gg-btn--secondary'}`}
              onClick={() => setLang(code)}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      {submitResult && (
        <div
          role="status"
          style={{
            marginBottom: 14,
            padding: '12px 14px',
            borderRadius: 8,
            background: 'var(--ops-confirmed-bg)',
            border: '1px solid #BFD8D1',
            color: 'var(--ops-confirmed)',
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          {submitResult}
        </div>
      )}

      {mode === 'victim' ? (
        <div className="ops-surface" style={{ padding: 'clamp(22px, 4vw, 32px)' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', margin: '0 0 8px' }}>
            {t.heading}
          </h2>
          <p style={{ margin: '0 0 20px', color: 'var(--ops-text-secondary)', fontSize: '0.96rem' }}>
            {t.sub}
          </p>

          {/* Show crash detection confirmation ONLY when an actual simulated detection exists */}
          {hasSimulatedDetection && (
            <div
              style={{
                padding: 14,
                borderRadius: 8,
                background: 'var(--ops-critical-bg)',
                border: '1px solid #EEC0B3',
                marginBottom: 18,
              }}
            >
              <div style={{ fontWeight: 700, color: 'var(--ops-critical)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={16} /> {t.detectedTitle} ({incident.code})
              </div>
              {incident.verification_remaining_sec > 0 && (
                <div className="gg-mono" style={{ fontSize: '0.88rem', marginTop: 6, color: 'var(--ops-critical)', fontWeight: 700 }}>
                  {t.countdownLabel} {incident.verification_remaining_sec}s
                </div>
              )}
            </div>
          )}

          <div style={{ display: 'grid', gap: 12 }}>
            <button
              type="button"
              className="gg-btn gg-btn--coral gg-btn--lg"
              style={{ width: '100%', minHeight: 56, fontSize: '1.05rem' }}
              disabled={busy}
              onClick={handleVictimAssist}
            >
              <PhoneCall size={19} /> {t.requestBtn}
            </button>
            <button
              type="button"
              className="gg-btn gg-btn--secondary gg-btn--lg"
              style={{ width: '100%', minHeight: 52 }}
              disabled={busy}
              onClick={handleVictimSafe}
            >
              <CheckCircle2 size={18} /> {t.safeBtn}
            </button>
          </div>
        </div>
      ) : (
        <div className="ops-surface" style={{ padding: 'clamp(20px, 4vw, 28px)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <h2 className="ops-section-h">{t.reportHeading}</h2>
            <span className="gg-mono" style={{ fontSize: '0.78rem', color: 'var(--ops-text-secondary)' }}>
              {step + 1} / {t.steps.length} · {t.steps[step]}
            </span>
          </div>

          <div style={{ height: 5, borderRadius: 99, background: 'var(--ops-divider)', overflow: 'hidden', marginBottom: 20 }}>
            <div style={{ width: `${((step + 1) / t.steps.length) * 100}%`, height: '100%', background: 'var(--color-rescue-teal)' }} />
          </div>

          {step === 0 && (
            <div style={{ display: 'grid', gap: 12 }}>
              <label style={{ fontWeight: 600, fontSize: '0.94rem' }}>{t.locPrompt}</label>
              <input
                type="number"
                step="0.1"
                min="35"
                max="58"
                value={kmMarker}
                onChange={(e) => setKmMarker(e.target.value)}
                style={{ padding: 12, borderRadius: 6, border: '1px solid var(--ops-divider-strong)', fontSize: '1rem' }}
              />
            </div>
          )}

          {step === 1 && (
            <div style={{ display: 'grid', gap: 12 }}>
              <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>{t.peoplePrompt}</div>
              <div style={{ display: 'flex', gap: 10 }}>
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`gg-btn gg-btn--lg ${peopleCount === n ? 'gg-btn--primary' : 'gg-btn--secondary'}`}
                    style={{ flex: 1 }}
                    onClick={() => setPeopleCount(n)}
                  >
                    {n}{n === 3 ? '+' : ''}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: 'grid', gap: 10 }}>
              <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>{t.condPrompt}</div>
              {[
                ['unconscious', t.condLabels.unconscious, unconscious, setUnconscious],
                ['bleeding', t.condLabels.bleeding, bleeding, setBleeding],
                ['entrapment', t.condLabels.entrapment, entrapment, setEntrapment],
                ['fire', t.condLabels.fire, fireHazard, setFireHazard],
              ].map(([k, lbl, val, setter]) => (
                <div key={k} style={{ padding: 10, borderRadius: 8, background: 'var(--ops-surface-alt)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{lbl}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[['Yes', true], ['No', false], [t.unknown, null]].map(([bLbl, bVal]) => (
                      <button
                        key={bLbl}
                        type="button"
                        className={`gg-btn gg-btn--sm ${val === bVal ? 'gg-btn--primary' : 'gg-btn--secondary'}`}
                        onClick={() => setter(bVal)}
                      >
                        {bLbl}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {step === 3 && (
            <div style={{ display: 'grid', gap: 10 }}>
              <label style={{ fontWeight: 600, fontSize: '0.94rem' }}>{t.notesPrompt}</label>
              <textarea
                rows={3}
                placeholder={t.notesPlaceholder}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                style={{ padding: 10, borderRadius: 6, border: '1px solid var(--ops-divider-strong)', fontSize: '0.94rem' }}
              />
            </div>
          )}

          {step === 4 && (
            <div style={{ display: 'grid', gap: 8, padding: 14, borderRadius: 8, background: 'var(--ops-surface-alt)', fontSize: '0.9rem' }}>
              <div><strong>NH-48 KM:</strong> {kmMarker}</div>
              <div><strong>People:</strong> {peopleCount}</div>
              <div><strong>Conditions:</strong> Unresponsive={String(unconscious ?? 'Unknown')}, Bleeding={String(bleeding ?? 'Unknown')}, Entrapment={String(entrapment ?? 'Unknown')}, Fire={String(fireHazard ?? 'Unknown')}</div>
              {notes && <div><strong>Notes:</strong> {notes}</div>}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 20 }}>
            <button
              type="button"
              className="gg-btn gg-btn--secondary"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              {t.back}
            </button>

            {step < t.steps.length - 1 ? (
              <button type="button" className="gg-btn gg-btn--primary" onClick={() => setStep((s) => s + 1)}>
                {t.next}
              </button>
            ) : (
              <button type="button" className="gg-btn gg-btn--primary" disabled={busy} onClick={handleBystanderSubmit}>
                {t.submitBtn}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function EmergencyIntakeWorkspace({ state, busy, onAction, api, onOpenStandalone }) {
  return (
    <div>
      <div className="ops-ws-header">
        <div>
          <h1 className="ops-ws-title">Emergency Intake</h1>
          <p className="ops-ws-sub">
            Mobile-first victim assistance and progressive 5-step bystander reporting.
          </p>
        </div>
        <button type="button" className="gg-btn gg-btn--secondary gg-btn--sm" onClick={onOpenStandalone}>
          <Smartphone size={14} /> Open Standalone Victim Route (/victim)
        </button>
      </div>
      <IntakeCore state={state} busy={busy} onAction={onAction} api={api} mobileStandalone={false} />
    </div>
  );
}

export function VictimMobileStandalone({ state, busy, onAction, api, onExit }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--ops-canvas)', padding: '20px 14px' }}>
      <IntakeCore state={state} busy={busy} onAction={onAction} api={api} mobileStandalone={true} onExit={onExit} />
    </div>
  );
}
