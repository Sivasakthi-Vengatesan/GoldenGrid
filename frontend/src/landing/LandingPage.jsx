import React from 'react';
import { LandingNav } from '../components/LandingNav';
import { CinematicHero } from './CinematicHero';
import { MissionSection } from './MissionSection';
import { SystemComparison } from './SystemComparison';
import { GoldenHourTimeline } from './GoldenHourTimeline';
import { FeatureNavigation } from './FeatureNavigation';
import { Chapter01Detect } from './Chapter01Detect';
import { Chapter02Decide } from './Chapter02Decide';
import { Chapter03Move } from './Chapter03Move';
import { Chapter04Deliver } from './Chapter04Deliver';
import { StakeholderExplorer } from './StakeholderExplorer';
import { ArchitectureExperience } from './ArchitectureExperience';
import { ImpactSection } from './ImpactSection';
import { SafetySection } from './SafetySection';
import { FinalCTA, Footer } from './FinalCTA';

export function LandingPage({ onNavigate }) {
  return (
    <div>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <LandingNav onNavigate={onNavigate} />
      <main id="main-content">
        <CinematicHero onNavigate={onNavigate} />
        <MissionSection />
        <SystemComparison />
        <GoldenHourTimeline />
        <FeatureNavigation />
        <Chapter01Detect />
        <Chapter02Decide />
        <Chapter03Move />
        <Chapter04Deliver />
        <StakeholderExplorer onNavigate={onNavigate} />
        <ArchitectureExperience />
        <ImpactSection />
        <SafetySection />
        <FinalCTA onNavigate={onNavigate} />
      </main>
      <Footer onNavigate={onNavigate} />
    </div>
  );
}
