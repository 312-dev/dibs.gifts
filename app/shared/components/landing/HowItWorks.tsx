'use client';

import React from 'react';
import { ListPlus, Users, CheckCircle2, MousePointerClick, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '@/shared/ui/card';

const steps = [
  {
    icon: ListPlus,
    title: 'Save any gift in two taps',
    description: 'Save ideas from your phone or computer. Pictures, sizes, and notes stay attached so you remember what you meant later.',
    bullets: ['Mark what you really need vs. nice extras', 'Keep separate lists for different events'],
    color: 'text-primary',
    gradient: 'from-primary/15 via-base-200/60 to-base-300/10',
    border: 'border-primary/30',
  },
  {
    icon: Users,
    title: 'Invite the whole crew with one link',
    description: 'Send one link to your group so everyone can make a list in the same place.',
    bullets: ['Decide who can add items and who can just view', 'Set up shared holidays, birthdays, and other events'],
    color: 'text-secondary',
    gradient: 'from-secondary/15 via-base-200/60 to-base-300/10',
    border: 'border-secondary/30',
  },
  {
    icon: CheckCircle2,
    title: 'Call dibs, keep surprises safe',
    description: 'Quietly claim a gift so others know you are getting it, while the person you are buying for stays in the dark.',
    bullets: ['Helpers can see what is covered and what is open', 'Optional reminders so gifts are bought on time'],
    color: 'text-accent',
    gradient: 'from-accent/15 via-base-200/60 to-base-300/10',
    border: 'border-accent/30',
  },
];

export const HowItWorks = () => {
  return (
    <section id="how-it-works" className="py-16 px-4 bg-base-200/50">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-base-100 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-base-content/70 border border-base-300 mb-4">
            <MousePointerClick className="w-4 h-4" />
            Built for every kind of group
          </div>
          <h2 className="text-3xl md:text-4xl font-heading text-base-content mb-3">
            Three friendly steps to keep gifting simple
          </h2>
          <p className="text-base text-base-content/60 max-w-2xl mx-auto">
            Less reading, more doing—each card matches something groups handle every week.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step, index) => (
            <Card
              key={index}
              hover
              className={`relative overflow-hidden border ${step.border} shadow-xl`}
            >
              <div className={`absolute inset-0 bg-linear-to-br ${step.gradient}`} aria-hidden />

              <CardContent className="relative z-10">
                {/* Icon */}
                <div
                  className="w-14 h-14 rounded-2xl bg-base-100/60 flex items-center justify-center mb-5 shadow-inner"
                  aria-hidden="true"
                >
                  <step.icon className={`w-7 h-7 ${step.color}`} />
                </div>

                {/* Content */}
                <h3 className="text-2xl font-heading text-base-content mb-2">
                  {step.title}
                </h3>
                <p className="text-base-content/70 text-sm leading-relaxed mb-4">
                  {step.description}
                </p>

                <ul className="space-y-2">
                  {step.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2 text-sm text-base-content/70">
                      <ShieldCheck className="w-4 h-4 text-base-content/40 mt-0.5" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
