import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Play, Compass, ShieldCheck } from 'lucide-react';
import { HeroAnimation } from './HeroAnimation';

export function CinematicHero({ onNavigate }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.gg-hero-reveal', {
        y: 26,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform',
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="home"
      ref={rootRef}
      style={{
        paddingBlock: 'clamp(36px, 5vw, 72px)',
        borderBottom: '1px solid var(--border-neutral)',
        background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF9F5 100%)',
      }}
    >
      <div className="gg-container">
        <div className="gg-grid-12" style={{ alignItems: 'center' }}>
          {/* Left 5-Column Editorial Narrative */}
          <div className="gg-col-5">
            <div className="gg-eyebrow gg-hero-reveal">
              <span className="gg-eyebrow__dot" />
              <span>THE INTELLIGENCE BEHIND EVERY SECOND</span>
            </div>

            <h1 className="gg-hero-h1 gg-hero-reveal">
              Every second{' '}
              <span
                style={{
                  color: 'var(--color-rescue-teal-dark)',
                  textDecoration: 'underline',
                  textDecorationColor: 'var(--color-golden-hour)',
                  textDecorationThickness: '6px',
                  textUnderlineOffset: '8px',
                }}
              >
                matters.
              </span>
            </h1>

            <p
              className="gg-hero-reveal"
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: 'clamp(1.2rem, 1.8vw, 1.55rem)',
                lineHeight: 1.32,
                color: 'var(--color-deep-ocean)',
                margin: '0 0 var(--space-4) 0',
                maxWidth: '30ch',
              }}
            >
              The shortest route isn&apos;t always the fastest route to appropriate care.
            </p>

            <p className="gg-lead gg-hero-reveal" style={{ maxWidth: '46ch' }}>
              GoldenGrid connects emergency detection, responders, ambulances and hospitals through
              one intelligent coordination network.
            </p>

            <div
              className="gg-hero-reveal"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                alignItems: 'center',
                marginBottom: 'var(--space-5)',
              }}
            >
              <button
                type="button"
                className="gg-btn gg-btn--primary gg-btn--lg"
                onClick={() => onNavigate('/simulation')}
              >
                <Play size={18} aria-hidden="true" />
                Experience the Simulation
              </button>

              <a href="#how-it-works" className="gg-btn gg-btn--secondary gg-btn--lg">
                <Compass size={18} aria-hidden="true" />
                Discover GoldenGrid
              </a>
            </div>

            <div className="gg-synthetic-note gg-hero-reveal">
              <ShieldCheck size={16} color="#226B62" aria-hidden="true" />
              <span>
                Interactive prototype. All emergency data is simulated. Does not replace 112 or
                professional emergency services.
              </span>
            </div>
          </div>

          {/* Right 7-Column 18-Second Looping Cinema + Geospatial Stage */}
          <div className="gg-col-7 gg-hero-reveal">
            <HeroAnimation />
          </div>
        </div>
      </div>
    </section>
  );
}
