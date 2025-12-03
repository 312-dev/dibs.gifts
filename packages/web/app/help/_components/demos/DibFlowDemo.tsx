'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gift, Check, Eye, EyeOff, User } from 'lucide-react';
import { Button } from '@/shared/ui/button';

type DemoStep = 'view' | 'click' | 'confirm' | 'hidden';

export function DibFlowDemo() {
  const [step, setStep] = useState<DemoStep>('view');
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    if (!isAutoPlaying) return;

    const steps: DemoStep[] = ['view', 'click', 'confirm', 'hidden'];
    const stepIndex = steps.indexOf(step);
    const nextStep = steps[(stepIndex + 1) % steps.length];

    const delay = step === 'hidden' ? 2000 : step === 'view' ? 1500 : 800;
    const timer = setTimeout(() => setStep(nextStep), delay);

    return () => clearTimeout(timer);
  }, [step, isAutoPlaying]);

  const resetDemo = () => {
    setStep('view');
    setIsAutoPlaying(true);
  };

  return (
    <div className="bg-base-200 rounded-xl p-6 my-8">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading font-semibold text-base-content">
          How Dibs Work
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

      {/* Mock Item Card */}
      <div className="bg-base-100 rounded-lg p-4 shadow-sm border border-base-300">
        <div className="flex gap-4">
          {/* Item image placeholder */}
          <div className="w-20 h-20 bg-base-200 rounded-lg flex items-center justify-center flex-shrink-0">
            <Gift className="h-8 w-8 text-base-content/40" />
          </div>

          {/* Item details */}
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-base-content">
              Cozy Winter Blanket
            </h4>
            <p className="text-sm text-base-content/60 mt-1">$49.99</p>

            {/* Dib button area */}
            <div className="mt-3">
              <AnimatePresence mode="wait">
                {step === 'view' && (
                  <motion.div
                    key="view"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                  >
                    <Button size="sm" variant="outline" className="gap-2">
                      <Gift className="h-4 w-4" />
                      Dib this
                    </Button>
                  </motion.div>
                )}

                {step === 'click' && (
                  <motion.div
                    key="click"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                  >
                    <Button size="sm" className="gap-2">
                      <motion.div
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 0.3 }}
                      >
                        <Gift className="h-4 w-4" />
                      </motion.div>
                      Dib this
                    </Button>
                  </motion.div>
                )}

                {step === 'confirm' && (
                  <motion.div
                    key="confirm"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                  >
                    <Button size="sm" variant="success" className="gap-2">
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                      >
                        <Check className="h-4 w-4" />
                      </motion.div>
                      Dibbed!
                    </Button>
                  </motion.div>
                )}

                {step === 'hidden' && (
                  <motion.div
                    key="hidden"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                  >
                    <Button size="sm" variant="success" className="gap-2">
                      <Check className="h-4 w-4" />
                      Dibbed!
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Visibility indicator */}
        <AnimatePresence>
          {(step === 'confirm' || step === 'hidden') && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 pt-4 border-t border-base-200"
            >
              <div className="flex items-center gap-6 text-sm">
                <div className="flex items-center gap-2 text-success">
                  <Eye className="h-4 w-4" />
                  <span>You can see your dib</span>
                </div>
                <div className="flex items-center gap-2 text-base-content/60">
                  <EyeOff className="h-4 w-4" />
                  <span>Owner can't see it</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Step indicator */}
      <div className="flex items-center justify-center gap-2 mt-4">
        {(['view', 'click', 'confirm', 'hidden'] as const).map((s, i) => (
          <motion.div
            key={s}
            className={`w-2 h-2 rounded-full ${
              step === s ? 'bg-primary' : 'bg-base-300'
            }`}
            animate={step === s ? { scale: 1.2 } : { scale: 1 }}
          />
        ))}
      </div>

      {/* Caption */}
      <motion.p
        key={step}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center text-sm text-base-content/60 mt-3"
      >
        {step === 'view' && 'See an item you want to get? Click "Dib this"'}
        {step === 'click' && 'Clicking the button...'}
        {step === 'confirm' && "You've dibbed it! The item is now reserved for you."}
        {step === 'hidden' && "The wishlist owner can't see who dibbed their items."}
      </motion.p>
    </div>
  );
}
