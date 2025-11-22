'use client';

import React from 'react';
import { HeroSection } from './HeroSection';
import { HowItWorks } from './HowItWorks';
import { FeatureShowcase } from './FeatureShowcase';
import { SignUpCTA } from './SignUpCTA';
import { LandingFooter } from './LandingFooter';

export const LandingPage = () => {
  return (
    <div className="min-h-screen bg-base-100">
      <HeroSection />
      <FeatureShowcase />
      <HowItWorks />
      <SignUpCTA />
      <LandingFooter />
    </div>
  );
};
