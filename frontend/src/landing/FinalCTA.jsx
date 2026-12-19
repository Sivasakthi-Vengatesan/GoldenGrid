import React from 'react';
import { Play, ArrowUpRight } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';

export function FinalCTA({ onNavigate }) {
  return (
    <section className="gg-section gg-section--gold" style={{ borderBottom: 'none' }}>
      <div className="gg-container">
        <div className="gg-grid-12" style={{ alignItems: 'center' }}>
          <div className="gg-col-7">
            <div className="gg-eyebrow">
              <span className="gg-eyebrow__dot" style={{ backgroundColor: 'var(--color-deep-ocean)' }} />
              <span>EXPERIENCE GOLDENGRID</span>
            </div>
            <h2 className="gg-h2">Every second deserves a better response.</h2>
            <p className="gg-lead">
              Experience the journey from the first emergency signal to coordinated, appropriate care.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="gg-btn gg-btn--primary gg-btn--lg"
                onClick={() => onNavigate('/simulation')}
              >
                <Play size={17} /> Launch Interactive Simulation
              </button>
              <a href="#technology" className="gg-btn gg-btn--secondary gg-btn--lg">
                Explore the Technology <ArrowUpRight size={17} />
              </a>
            </div>
          </div>

          <div className="gg-col-5">
            <div className="gg-panel" style={{ padding: 22 }}>
              <svg viewBox="0 0 420 130" role="img" aria-label="Route motif connecting Detect, Coordinate and Appropriate Care" style={{ width: '100%', height: 'auto' }}>
                <path d="M 32 92 Q 130 28 210 66 T 386 38" fill="none" stroke="#DCE5E2" strokeWidth="6" strokeLinecap="round" />
                <path d="M 32 92 Q 130 28 210 66 T 386 38" fill="none" stroke="#39998E" strokeWidth="4" strokeLinecap="round" />
                <circle cx="32" cy="92" r="9" fill="#DA674A" stroke="#FFFFFF" strokeWidth="2" />
                <circle cx="210" cy="66" r="10" fill="#FFDC7C" stroke="#2B4D59" strokeWidth="2.5" />
                <rect x="372" y="24" width="28" height="28" rx="7" fill="#2B4D59" />
                <text x="386" y="43" textAnchor="middle" fontSize="13" fontWeight="800" fill="#FFDC7C">H</text>
                <text x="16" y="116" fontSize="10" fontFamily="IBM Plex Mono" fontWeight="700" fill="#2B4D59">Detect</text>
                <text x="180" y="96" fontSize="10" fontFamily="IBM Plex Mono" fontWeight="700" fill="#2B4D59">Coordinate</text>
                <text x="310" y="72" fontSize="10" fontFamily="IBM Plex Mono" fontWeight="700" fill="#226B62">Appropriate Care</text>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer({ onNavigate }) {
  return (
    <footer style={{ backgroundColor: 'var(--color-deep-ocean)', color: '#FFFFFF', paddingBlock: '56px 36px' }}>
      <div className="gg-container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 32,
            paddingBottom: 36,
            borderBottom: '1px solid rgba(255,255,255,0.16)',
          }}
        >
          <div>
            <BrandMark darkText={false} />
            <p style={{ marginTop: 14, color: 'rgba(255,255,255,0.84)', fontSize: '0.92rem' }}>
              GoldenGrid — Every Second Matters. An intelligent, offline-resilient Golden Hour
              coordination prototype for road-crash emergencies.
            </p>
          </div>

          <div>
            <h4 style={{ margin: '0 0 12px', fontFamily: 'var(--font-display)', color: '#FFDC7C', fontSize: '0.95rem' }}>
              Landing Navigation
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8, fontSize: '0.9rem' }}>
              <li><a href="#home">Home</a></li>
              <li><a href="#how-it-works">How It Works</a></li>
              <li><a href="#features">All 10 Features</a></li>
              <li><a href="#technology">System Architecture</a></li>
              <li><a href="#impact">Impact &amp; Feasibility</a></li>
              <li><a href="#safety">Safety &amp; Privacy</a></li>
            </ul>
          </div>

          <div>
            <h4 style={{ margin: '0 0 12px', fontFamily: 'var(--font-display)', color: '#FFDC7C', fontSize: '0.95rem' }}>
              Operational Platform
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8, fontSize: '0.9rem' }}>
              <li><button type="button" onClick={() => onNavigate('/command-centre')} style={{ background: 'none', border: 'none', color: '#FFFFFF', padding: 0, cursor: 'pointer' }}>Command Centre</button></li>
              <li><button type="button" onClick={() => onNavigate('/simulation')} style={{ background: 'none', border: 'none', color: '#FFFFFF', padding: 0, cursor: 'pointer' }}>Interactive Simulation</button></li>
              <li><button type="button" onClick={() => onNavigate('/responder')} style={{ background: 'none', border: 'none', color: '#FFFFFF', padding: 0, cursor: 'pointer' }}>First Responder</button></li>
              <li><button type="button" onClick={() => onNavigate('/ambulance')} style={{ background: 'none', border: 'none', color: '#FFFFFF', padding: 0, cursor: 'pointer' }}>Ambulance Crew</button></li>
              <li><button type="button" onClick={() => onNavigate('/hospital')} style={{ background: 'none', border: 'none', color: '#FFFFFF', padding: 0, cursor: 'pointer' }}>Hospital Console</button></li>
              <li><button type="button" onClick={() => onNavigate('/traffic-control')} style={{ background: 'none', border: 'none', color: '#FFFFFF', padding: 0, cursor: 'pointer' }}>Traffic Control</button></li>
            </ul>
          </div>

          <div>
            <h4 style={{ margin: '0 0 12px', fontFamily: 'var(--font-display)', color: '#FFDC7C', fontSize: '0.95rem' }}>
              Prototype Status &amp; Disclaimer
            </h4>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.84)', fontSize: '0.86rem', lineHeight: 1.55 }}>
              Supports authorised responders; does not replace 112, dispatchers, clinicians or
              clinical verification. Prototype status: synthetic data simulation only.
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            paddingTop: 22,
            fontSize: '0.82rem',
            color: 'rgba(255,255,255,0.75)',
          }}
        >
          <span>© 2026 GoldenGrid Prototype · Every Second Matters.</span>
          <span className="gg-mono">SYNTHETIC SIMULATION · NO REAL EMERGENCY DISPATCH</span>
        </div>
      </div>
    </footer>
  );
}
