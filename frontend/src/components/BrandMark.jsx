import React from 'react';

export function BrandMark({ size = 34, darkText = true }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="9" fill="#2B4D59" />
        <path
          d="M8 18C8 12.477 12.477 8 18 8C23.523 8 28 12.477 28 18C28 23.523 23.523 28 18 28"
          stroke="#FFDC7C"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M10 18H14.5L16.75 13.5L19.75 22.5L22 18H26"
          stroke="#39998E"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="28" r="2.2" fill="#FFAA67" />
      </svg>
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
