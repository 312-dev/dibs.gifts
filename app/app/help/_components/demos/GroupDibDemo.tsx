'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Gift, DollarSign, Check, UserPlus } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';

type DemoStep = 'view' | 'start' | 'invite' | 'join' | 'complete';

const contributors = [
  { name: 'You', color: 'bg-primary', amount: '$40' },
  { name: 'Mom', color: 'bg-secondary', amount: '$30' },
  { name: 'Dad', color: 'bg-accent', amount: '$30' },
];

export function GroupDibDemo() {
  const [step, setStep] = useState<DemoStep>('view');
  const [visibleContributors, setVisibleContributors] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    if (!isAutoPlaying) return;

    if (step === 'view') {
      const timer = setTimeout(() => setStep('start'), 1500);
      return () => clearTimeout(timer);
    }

    if (step === 'start') {
      setVisibleContributors(1);
      const timer = setTimeout(() => setStep('invite'), 800);
      return () => clearTimeout(timer);
    }

    if (step === 'invite') {
      const timer = setTimeout(() => setStep('join'), 1000);
      return () => clearTimeout(timer);
    }

    if (step === 'join') {
      if (visibleContributors < contributors.length) {
        const timer = setTimeout(
          () => setVisibleContributors((prev) => prev + 1),
          600
        );
        return () => clearTimeout(timer);
      } else {
        const timer = setTimeout(() => setStep('complete'), 800);
        return () => clearTimeout(timer);
      }
    }

    if (step === 'complete') {
      const timer = setTimeout(() => {
        setStep('view');
        setVisibleContributors(0);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [step, visibleContributors, isAutoPlaying]);

  const resetDemo = () => {
    setStep('view');
    setVisibleContributors(0);
    setIsAutoPlaying(true);
  };

  const totalAmount = contributors
    .slice(0, visibleContributors)
    .reduce((sum, c) => sum + parseInt(c.amount.replace('$', '')), 0);

  return (
    <div className="bg-base-200 rounded-xl p-6 my-8">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading font-semibold text-base-content">
          Group Dibs: Team Up for Big Gifts
        </h3>
        <button
          onClick={() => {
            setIsAutoPlaying(!isAutoPlaying);
            if (!isAutoPlaying) resetDemo();
          }}
          className="btn btn-xs btn-ghost"
        >
          {isAutoPlaying ? 'Pause' : 'Play'}
        </button>
      </div>

      {/* Mock expensive item */}
      <div className="bg-base-100 rounded-lg p-4 shadow-sm border border-base-300">
        <div className="flex gap-4">
          <div className="w-20 h-20 bg-base-200 rounded-lg flex items-center justify-center flex-shrink-0">
            <Gift className="h-8 w-8 text-base-content/40" />
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-medium text-base-content">
                  New Gaming Console
                </h4>
                <p className="text-lg font-bold text-primary mt-1">$100</p>
              </div>
              <Badge variant="warning" size="sm">
                <DollarSign className="h-3 w-3 mr-1" />
                Big ticket
              </Badge>
            </div>

            {/* Group dib button / progress */}
            <div className="mt-3">
              <AnimatePresence mode="wait">
                {step === 'view' && (
                  <motion.div
                    key="view"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <Button size="sm" variant="outline" className="gap-2">
                      <Users className="h-4 w-4" />
                      Start Group Dib
                    </Button>
                  </motion.div>
                )}

                {(step === 'start' || step === 'invite' || step === 'join') && (
                  <motion.div
                    key="progress"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-3"
                  >
                    {/* Progress bar */}
                    <div>
                      <div className="flex justify-between text-xs text-base-content/60 mb-1">
                        <span>${totalAmount} raised</span>
                        <span>$100 goal</span>
                      </div>
                      <div className="h-2 bg-base-200 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-gradient-to-r from-primary via-secondary to-accent"
                          initial={{ width: 0 }}
                          animate={{ width: `${(totalAmount / 100) * 100}%` }}
                          transition={{ duration: 0.5 }}
                        />
                      </div>
                    </div>

                    {/* Contributors */}
                    <div className="flex items-center gap-1">
                      {contributors.slice(0, visibleContributors).map((c, i) => (
                        <motion.div
                          key={c.name}
                          initial={{ opacity: 0, scale: 0, x: -10 }}
                          animate={{ opacity: 1, scale: 1, x: 0 }}
                          className="flex items-center"
                        >
                          <div
                            className={`w-6 h-6 rounded-full ${c.color} flex items-center justify-center text-white text-xs font-bold ${
                              i > 0 ? '-ml-1' : ''
                            }`}
                            style={{ zIndex: contributors.length - i }}
                          >
                            {c.name[0]}
                          </div>
                        </motion.div>
                      ))}
                      {step === 'invite' && (
                        <motion.button
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="btn btn-xs btn-ghost ml-1"
                        >
                          <UserPlus className="h-3 w-3" />
                        </motion.button>
                      )}
                    </div>
                  </motion.div>
                )}

                {step === 'complete' && (
                  <motion.div
                    key="complete"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                  >
                    <Button size="sm" variant="success" className="gap-2 w-full">
                      <Check className="h-4 w-4" />
                      Fully Funded! Group Dib Complete
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Caption */}
      <motion.p
        key={step}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center text-sm text-base-content/60 mt-4"
      >
        {step === 'view' && 'Big ticket item? Start a group dib!'}
        {step === 'start' && 'You start by pledging your amount...'}
        {step === 'invite' && 'Invite family members to chip in'}
        {step === 'join' && 'Others join and add their contributions'}
        {step === 'complete' && 'When the goal is reached, the gift is fully dibbed!'}
      </motion.p>

      {/* Step indicator */}
      <div className="flex items-center justify-center gap-2 mt-3">
        {(['view', 'start', 'invite', 'join', 'complete'] as const).map((s) => (
          <motion.div
            key={s}
            className={`w-2 h-2 rounded-full ${
              step === s ? 'bg-primary' : 'bg-base-300'
            }`}
            animate={step === s ? { scale: 1.2 } : { scale: 1 }}
          />
        ))}
      </div>
    </div>
  );
}
