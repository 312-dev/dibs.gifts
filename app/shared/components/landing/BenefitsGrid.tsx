'use client';

import React from 'react';
import { Card, CardContent } from '@/shared/ui/card';
import {
  Users2,
  Wand2,
  Lock,
  Bookmark,
  Sparkles,
  Heart,
} from 'lucide-react';

const benefits = [
  {
    icon: Users2,
    title: 'No More Double Gifts',
    description: 'Everyone can see what\'s already spoken for, so people don\'t buy the same thing twice.',
    color: 'text-primary',
    bgColor: 'bg-primary/10',
  },
  {
    icon: Wand2,
    title: 'Works for All Ages',
    description: 'No passwords to remember. We send a one-time sign-in link to your email, so it\'s easy for grandparents, roommates, teammates, and teens.',
    color: 'text-secondary',
    bgColor: 'bg-secondary/10',
  },
  {
    icon: Lock,
    title: 'Private Groups',
    description: 'Make separate spaces for every crew—friends, coworkers, neighbors, or family. You choose who can see each list.',
    color: 'text-accent',
    bgColor: 'bg-accent/10',
  },
  {
    icon: Bookmark,
    title: 'Add From Anywhere',
    description: 'Save gifts from almost any website with a couple of clicks. We pull in the picture, link, and price for you.',
    color: 'text-info',
    bgColor: 'bg-info/10',
  },
  {
    icon: Sparkles,
    title: 'Actually Fun to Use',
    description: 'Clean screens, gentle animations, and small touches that make planning gifts feel pleasant instead of like a chore.',
    color: 'text-warning',
    bgColor: 'bg-warning/10',
  },
  {
    icon: Heart,
    title: 'Free Forever',
    description: 'No premium tiers, no hidden costs, no ads. Just a simple tool for groups who love giving gifts.',
    color: 'text-error',
    bgColor: 'bg-error/10',
  },
];

export const BenefitsGrid = () => {
  return (
    <section className="py-20 px-4 bg-base-200/50">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-heading text-base-content mb-4">
            Why dib.gifts?
          </h2>
          <p className="text-lg text-base-content/60 max-w-2xl mx-auto">
            Wishlists that actually work for families and friend groups.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {benefits.map((benefit, index) => (
            <Card key={index} hover>
              <CardContent className="pt-6">
                <div className={`w-12 h-12 rounded-xl ${benefit.bgColor} flex items-center justify-center mb-4`}>
                  <benefit.icon className={`w-6 h-6 ${benefit.color}`} />
                </div>
                <h3 className="text-lg font-heading text-base-content mb-2">
                  {benefit.title}
                </h3>
                <p className="text-base-content/60 text-sm leading-relaxed">
                  {benefit.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
