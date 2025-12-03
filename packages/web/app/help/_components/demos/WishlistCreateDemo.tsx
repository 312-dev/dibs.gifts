'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Gift, Check, Sparkles } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';

type DemoStep = 'start' | 'typing' | 'adding' | 'complete';

const mockItems = [
  { name: 'Cozy Blanket', price: '$49' },
  { name: 'Book Set', price: '$35' },
  { name: 'Wireless Headphones', price: '$89' },
];

export function WishlistCreateDemo() {
  const [step, setStep] = useState<DemoStep>('start');
  const [typedText, setTypedText] = useState('');
  const [addedItems, setAddedItems] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  const wishlistName = 'Birthday Wishlist';

  useEffect(() => {
    if (!isAutoPlaying) return;

    if (step === 'start') {
      const timer = setTimeout(() => setStep('typing'), 1500);
      return () => clearTimeout(timer);
    }

    if (step === 'typing') {
      if (typedText.length < wishlistName.length) {
        const timer = setTimeout(
          () => setTypedText(wishlistName.slice(0, typedText.length + 1)),
          80
        );
        return () => clearTimeout(timer);
      } else {
        const timer = setTimeout(() => setStep('adding'), 500);
        return () => clearTimeout(timer);
      }
    }

    if (step === 'adding') {
      if (addedItems < mockItems.length) {
        const timer = setTimeout(
          () => setAddedItems((prev) => prev + 1),
          700
        );
        return () => clearTimeout(timer);
      } else {
        const timer = setTimeout(() => setStep('complete'), 800);
        return () => clearTimeout(timer);
      }
    }

    if (step === 'complete') {
      const timer = setTimeout(() => {
        setStep('start');
        setTypedText('');
        setAddedItems(0);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [step, typedText, addedItems, isAutoPlaying]);

  const resetDemo = () => {
    setStep('start');
    setTypedText('');
    setAddedItems(0);
    setIsAutoPlaying(true);
  };

  return (
    <div className="bg-base-200 rounded-xl p-6 my-8">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading font-semibold text-base-content">
          Creating a Wishlist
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

      {/* Mock Create Wishlist Form */}
      <div className="bg-base-100 rounded-lg p-4 shadow-sm border border-base-300">
        {/* Name input */}
        <div className="mb-4">
          <label className="text-sm font-medium text-base-content/70 mb-1 block">
            Wishlist name
          </label>
          <div className="relative">
            <input
              type="text"
              value={typedText}
              readOnly
              className="input input-bordered w-full"
              placeholder="Enter a name..."
            />
            {step === 'typing' && (
              <motion.div
                className="absolute right-3 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-primary"
                animate={{ opacity: [1, 0] }}
                transition={{ duration: 0.5, repeat: Infinity }}
              />
            )}
          </div>
        </div>

        {/* Items section */}
        <AnimatePresence>
          {(step === 'adding' || step === 'complete') && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-2 mb-4"
            >
              <label className="text-sm font-medium text-base-content/70 block">
                Items
              </label>
              {mockItems.slice(0, addedItems).map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-3 p-2 bg-base-200 rounded-lg"
                >
                  <div className="w-8 h-8 bg-base-300 rounded flex items-center justify-center">
                    <Gift className="h-4 w-4 text-base-content/40" />
                  </div>
                  <span className="flex-1 text-sm">{item.name}</span>
                  <Badge variant="outline" size="sm">{item.price}</Badge>
                </motion.div>
              ))}
              {step === 'adding' && addedItems < mockItems.length && (
                <motion.div
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1, repeat: Infinity }}
                  className="flex items-center gap-2 text-sm text-base-content/60 p-2"
                >
                  <Plus className="h-4 w-4" />
                  Adding items...
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Create button */}
        <AnimatePresence mode="wait">
          {step === 'complete' ? (
            <motion.div
              key="complete"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <Button variant="success" className="w-full gap-2">
                <Check className="h-4 w-4" />
                Wishlist Created!
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="create"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
            >
              <Button
                variant="default"
                className="w-full gap-2"
                disabled={step === 'start'}
              >
                <Plus className="h-4 w-4" />
                Create Wishlist
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Success celebration */}
      <AnimatePresence>
        {step === 'complete' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-center gap-2 mt-4 text-success"
          >
            <Sparkles className="h-4 w-4" />
            <span className="text-sm font-medium">Ready to share with family!</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Step indicator */}
      <div className="flex items-center justify-center gap-2 mt-4">
        {(['start', 'typing', 'adding', 'complete'] as const).map((s) => (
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
