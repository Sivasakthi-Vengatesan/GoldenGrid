import React from 'react';

export function BrandMark({ size = 34, darkText = true }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <img
        src="/static/images/goldengrid-icon.jpg"
        alt=""
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          objectFit: 'cover',
          borderRadius: Math.max(6, Math.round(size * 0.24)),
          border: '1.5px solid rgba(255, 220, 124, 0.5)',
          flexShrink: 0,
          display: 'block',
        }}
      />
      <span
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 800,
          fontSize: '1.22rem',
          letterSpacing: '-0.025em',
          color: darkText ? 'var(--color-deep-ocean)' : '#FFFFFF',
        }}
      >
        GoldenGrid
      </span>
    </span>
  );
}
