import React from 'react';

export function BrandMark({ size = 34, darkText = true, subtitle = null }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <img
        src="/static/images/goldengrid-icon.jpg"
        alt="GoldenGrid logo"
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          objectFit: 'cover',
          borderRadius: Math.max(7, Math.round(size * 0.25)),
          border: '1.5px solid rgba(255, 220, 124, 0.72)',
          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.28)',
          flexShrink: 0,
          display: 'block',
        }}
      />
      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: subtitle ? '1.14rem' : '1.22rem',
            letterSpacing: '-0.025em',
            color: darkText ? 'var(--color-deep-ocean)' : '#FFFFFF',
            textShadow: darkText ? 'none' : '0 1px 2px rgba(0, 0, 0, 0.5)',
          }}
        >
          GoldenGrid
        </span>
        {subtitle && (
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 500,
              color: darkText ? 'var(--text-secondary)' : '#CFE6EA',
              letterSpacing: '0.02em',
              marginTop: 2,
              textShadow: darkText ? 'none' : '0 1px 2px rgba(0, 0, 0, 0.55)',
            }}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
