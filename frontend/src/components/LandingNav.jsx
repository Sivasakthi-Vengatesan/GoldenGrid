import React, { useEffect, useState } from 'react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { BrandMark } from './BrandMark';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'how-it-works', label: 'How It Works', href: '#how-it-works' },
  { id: 'features', label: 'Features', href: '#features' },
  { id: 'technology', label: 'Technology', href: '#technology' },
  { id: 'impact', label: 'Impact', href: '#impact' },
  { id: 'safety', label: 'Safety', href: '#safety' },
];

export function LandingNav({ onNavigate }) {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(Boolean);
    if (sections.length === 0 || typeof IntersectionObserver === 'undefined') {
      return () => window.removeEventListener('scroll', onScroll);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.05, 0.25, 0.6] }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => {
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, []);

  return (
    <header className={`gg-nav ${scrolled ? 'gg-nav--scrolled' : ''}`}>
      <div className="gg-container gg-nav__inner">
        <a
          href="#home"
          aria-label="GoldenGrid Home"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <BrandMark />
        </a>

        <nav aria-label="Primary Navigation" className="gg-nav__links">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              aria-current={activeId === item.id ? 'location' : undefined}
              className={`gg-nav__link ${activeId === item.id ? 'gg-nav__link--active' : ''}`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="gg-btn gg-btn--primary"
            onClick={() => onNavigate('/platform')}
          >
            Launch Platform
            <ArrowUpRight size={17} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="gg-btn gg-btn--secondary gg-nav__mobile-btn"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          style={{
            borderTop: '1px solid var(--border-neutral)',
            background: '#FFFFFF',
            padding: '16px 20px 22px',
          }}
        >
          <nav aria-label="Mobile Navigation" style={{ display: 'grid', gap: 6 }}>
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                style={{
                  padding: '10px 8px',
                  borderRadius: 8,
                  fontWeight: activeId === item.id ? 700 : 500,
                  background: activeId === item.id ? 'var(--surface-pale-teal)' : 'transparent',
                  color: activeId === item.id ? 'var(--color-rescue-teal-dark)' : 'var(--color-deep-ocean)',
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
