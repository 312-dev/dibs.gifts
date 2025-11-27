'use client';

import React from 'react';
import { HeroSection } from './HeroSection';
import { HowItWorks } from './HowItWorks';
import { FeatureShowcase } from './FeatureShowcase';
import { SignUpCTA } from './SignUpCTA';
import { LandingFooter } from './LandingFooter';

export const LandingPage = () => {
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* Hero Section - base-100 background */}
      <div className="relative bg-base-100">
        {/* Hero background decorations */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute inset-0 opacity-60 bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.18),transparent_55%)]" />
          <div className="absolute -top-32 left-1/2 w-[120vw] h-[120vw] -translate-x-1/2 bg-primary/5 blur-3xl" />
        </div>
        <HeroSection />
      </div>

      {/* Feature Showcase - darker base-200 background for contrast */}
      <div className="bg-base-200">
        <FeatureShowcase />
      </div>

      {/* How It Works - back to base-100 */}
      <div className="bg-base-100">
        <HowItWorks />
      </div>

      {/* CTA Section - base-200 again */}
      <div className="bg-base-200">
        <SignUpCTA />
      </div>

      {/* Footer */}
      <LandingFooter />
    </div>
  );
};
