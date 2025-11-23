'use client';

import React from 'react';
import { HeroSection } from './HeroSection';
import { HowItWorks } from './HowItWorks';
import { FeatureShowcase } from './FeatureShowcase';
import { SignUpCTA } from './SignUpCTA';
import { LandingFooter } from './LandingFooter';

export const LandingPage = () => {
  return (
    <div className="relative min-h-screen bg-base-100 overflow-x-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 opacity-60 bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.18),transparent_55%)]" />
        <div className="absolute -top-32 left-1/2 w-[120vw] h-[120vw] -translate-x-1/2 bg-primary/5 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-[60vw] h-[60vh] bg-secondary/5 blur-[220px]" />
      </div>
      <HeroSection />
      <FeatureShowcase />
      <HowItWorks />
      <SignUpCTA />
      <LandingFooter />
    </div>
  );
};
