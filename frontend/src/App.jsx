import React, { Suspense, lazy, useEffect, useState } from 'react';
import { LandingPage } from './landing/LandingPage';

const PlatformShell = lazy(() =>
  import('./platform/PlatformShell').then((m) => ({ default: m.PlatformShell }))
);

const PLATFORM_PREFIXES = [
  '/platform',
  '/command-centre',
  '/intake',
  '/victim',
  '/simulation',
  '/responder',
  '/ambulance',
  '/hospital',
  '/traffic-control',
  '/intelligence',
  '/analytics',
  '/audit',
  '/network',
  '/settings',
];

function isPlatformPath(path) {
  const clean = path.split('?')[0];
  return PLATFORM_PREFIXES.some((p) => clean.startsWith(p));
}

export default function App() {
  const [path, setPath] = useState(() => `${window.location.pathname}${window.location.search}`);

  useEffect(() => {
    const onPop = () => {
      setPath(`${window.location.pathname}${window.location.search}`);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (nextPath, scrollTop = true) => {
    if (nextPath !== path) {
      window.history.pushState({}, '', nextPath);
      setPath(nextPath);
    }
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  if (isPlatformPath(path)) {
    return (
      <Suspense
        fallback={
          <div style={{ padding: 48, textAlign: 'center', fontFamily: 'var(--font-sans)', color: 'var(--color-deep-ocean)' }}>
            Loading GoldenGrid Emergency Operations Intelligence...
          </div>
        }
      >
        <PlatformShell currentPath={path} onNavigate={navigate} />
      </Suspense>
    );
  }

  return <LandingPage onNavigate={navigate} />;
}
