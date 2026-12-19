import React from 'react';

const CHAPTERS = [
  {
    id: 'chapter-01',
    num: '01',
    title: 'Detect & understand',
    items: [
      { id: 'feat-crashsense', label: '01 CrashSense' },
      { id: 'feat-triage', label: '02 Silent Triage' },
      { id: 'feat-merge', label: '03 Incident Merge' },
    ],
  },
  {
    id: 'chapter-02',
    num: '02',
    title: 'Decide & coordinate',
    items: [
      { id: 'feat-hospital', label: '04 Right Hospital' },
      { id: 'feat-twin', label: '05 Digital Twin' },
      { id: 'feat-readiness', label: '06 Readiness' },
    ],
  },
  {
    id: 'chapter-03',
    num: '03',
    title: 'Move without disconnection',
    items: [
      { id: 'feat-mesh', label: '07 Rescue Mesh' },
      { id: 'feat-corridor', label: '08 Green Corridor' },
    ],
  },
  {
    id: 'chapter-04',
    num: '04',
    title: 'Deliver appropriate care',
    items: [
      { id: 'feat-passport', label: '09 Medical Passport' },
      { id: 'feat-handover', label: '10 Trauma Handover' },
    ],
  },
];

export function FeatureNavigation() {
  return (
    <section
      id="features"
      style={{
        paddingBlock: 'clamp(40px, 5vw, 64px)',
        background: '#FFFFFF',
        borderBottom: '1px solid var(--border-neutral)',
        scrollMarginTop: 84,
      }}
    >
      <div className="gg-container">
        <div className="gg-grid-12" style={{ alignItems: 'end', marginBottom: 24 }}>
          <div className="gg-col-7">
            <div className="gg-eyebrow">
              <span className="gg-eyebrow__dot" />
              <span>TEN CORE CAPABILITIES · FOUR CHAPTERS</span>
            </div>
            <h2 className="gg-h2" style={{ marginBottom: 0 }}>
              Every stage engineered to remove avoidable delay.
            </h2>
          </div>
          <div className="gg-col-5">
            <p className="gg-body">
              Jump directly to any capability below or scroll sequentially through all four operational chapters.
            </p>
          </div>
        </div>

        <nav
          aria-label="GoldenGrid ten-feature chapter index"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: 12,
          }}
        >
          {CHAPTERS.map((ch) => (
            <div
              key={ch.id}
              style={{
                padding: '14px 16px',
                borderRadius: 12,
                background: 'var(--surface-ivory)',
                border: '1px solid var(--border-neutral)',
              }}
            >
              <a
                href={`#${ch.id}`}
                style={{ display: 'block', marginBottom: 8 }}
              >
                <span className="gg-mono" style={{ fontSize: '0.72rem', color: 'var(--color-rescue-teal-dark)', fontWeight: 700 }}>
                  CHAPTER {ch.num}
                </span>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.05rem', color: 'var(--color-deep-ocean)' }}>
                  {ch.title}
                </div>
              </a>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {ch.items.map((it) => (
                  <a
                    key={it.id}
                    href={`#${it.id}`}
                    className="gg-mono"
                    style={{
                      fontSize: '0.74rem',
                      padding: '4px 8px',
                      borderRadius: 6,
                      background: '#FFFFFF',
                      border: '1px solid var(--border-neutral)',
                      color: 'var(--color-deep-ocean)',
                    }}
                  >
                    {it.label}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>
    </section>
  );
}
