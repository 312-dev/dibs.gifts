'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronDown, Gift } from 'lucide-react';
import { DynamicCanvasConfettiEffect } from '../DynamicConfetti';
import { Card, CardContent } from '@/shared/ui';

const GiftBow = ({ className = '' }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 300 300"
    className={`text-primary-content ${className}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="24"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M 45 85 Q 15 50 40 20 Q 85 35 105 75 Q 80 100 45 85 Z" />
    <path d="M 255 85 Q 285 50 260 20 Q 215 35 195 75 Q 220 100 255 85 Z" />
    <circle cx="150" cy="90" r="20" />
  </svg>
);

const heroBackgroundImage =
  'https://images.unsplash.com/photo-1669994889551-de93ef95d0f1?auto=format&fit=crop&w=2400&q=80';

type WishlistShowcaseStatus = 'dibbed' | 'dibbing' | 'available';

interface WishlistShowcaseItem {
  id: string;
  title: string;
  meta: string;
  price: string;
  dibber: string;
  status: WishlistShowcaseStatus;
}

const wishlistShowcaseItems: WishlistShowcaseItem[] = [
  {
    id: 'headphones',
    title: 'Wireless Headphones',
    meta: 'Color: Black',
    price: '$299',
    dibber: 'Mom',
    status: 'dibbed',
  },
  {
    id: 'hoodie',
    title: 'Cozy Winter Hoodie',
    meta: 'Size: Large · Color: Navy',
    price: '$65',
    dibber: 'Dad',
    status: 'dibbed',
  },
  {
    id: 'game',
    title: 'Popular Video Game',
    meta: 'Any Console',
    price: '$60',
    dibber: 'Alex',
    status: 'dibbed',
  },
  {
    id: 'coffee',
    title: 'Pour-Over Coffee Kettle',
    meta: 'Matte Black',
    price: '$149',
    dibber: '',
    status: 'available',
  },
];

// Photo credit exported for use in footer
export const heroPhotoCredit = {
  photographer: 'Elena Mozhvilo',
  photographerUrl: 'https://unsplash.com/@miracleday',
  photoUrl: 'https://unsplash.com/photos/a-close-up-of-a-bow-tie-wtkRGOBIpfc',
};

export const HeroSection = () => {
  const [isHovering, setIsHovering] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [buttonRect, setButtonRect] = React.useState<DOMRect | null>(null);
  const [dibbedItems, setDibbedItems] = React.useState<Set<number>>(new Set());
  const buttonRef = React.useRef<HTMLDivElement | null>(null);
  const dibButtonRefs = React.useRef<Map<number, HTMLButtonElement>>(new Map());
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToHowItWorks = React.useCallback(() => {
    const section = document.getElementById('how-it-works');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const triggerConfetti = React.useCallback((rect: DOMRect) => {
    setButtonRect(rect);
    setShowConfetti(true);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setShowConfetti(false);
      timeoutRef.current = null;
    }, 1400);
  }, []);

  const triggerDibConfetti = React.useCallback((index: number) => {
    const button = dibButtonRefs.current.get(index);
    if (button) {
      const rect = button.getBoundingClientRect();
      triggerConfetti(rect);
      // Mark item as dibbed after confetti animation completes
      setTimeout(() => {
        setDibbedItems(prev => new Set(prev).add(index));
      }, 1400);
    }
  }, [triggerConfetti]);

  const handleMouseEnter = React.useCallback(() => {
    setIsHovering(true);
    if (buttonRef.current) {
      const bounds = buttonRef.current.getBoundingClientRect();
      const centerX = bounds.left + bounds.width / 2;
      const centerY = bounds.top + bounds.height / 2;
      const centerRect = new DOMRect(centerX, centerY, 1, 1);
      triggerConfetti(centerRect);
    }
  }, [triggerConfetti]);

  const handleMouseLeave = React.useCallback(() => {
    setIsHovering(false);
  }, []);

  React.useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);


  return (
    <section className="relative min-h-[85vh] flex flex-col justify-center px-4 py-16 overflow-hidden">
      {/* Unsplash background image with heavy dimming */}
      <div
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${heroBackgroundImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
        aria-hidden="true"
      />
      {/* Gradient overlays to dim the background and prioritize content */}
      <div className="absolute inset-0 bg-linear-to-b from-base-100/80 via-base-100/70 to-base-100/80 pointer-events-none z-0" />
      <div className="absolute inset-0 bg-linear-to-r from-base-100/70 via-base-100/30 to-base-100/70 pointer-events-none z-0" />
      <div className="absolute inset-0 bg-linear-to-br from-primary/5 via-transparent to-secondary/10 mix-blend-soft-light pointer-events-none z-0" />
      {/* Blur blobs for additional depth */}
      <div className="absolute -top-32 right-[-10%] w-[420px] h-[420px] bg-primary/20 blur-3xl opacity-40 z-0" />
      <div className="absolute bottom-0 left-[-15%] w-[520px] h-[520px] bg-secondary/20 blur-[200px] opacity-30 z-0" />


      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-12 lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center">
        <div className="text-center lg:text-left">
          <div className="inline-block mb-10" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
            <div className="inline-flex items-center gap-1 group cursor-pointer select-none">
              <div
                ref={buttonRef}
                className={`relative bg-base-100 text-primary px-6 py-2 rounded-xl font-black text-6xl md:text-7xl shadow-xl border-2 border-base-200 transition-all duration-300 ${
                  isHovering ? 'scale-105 rotate-2' : ''
                }`}
              >
                <GiftBow className="absolute w-16 h-16 -top-6 left-1/2 -translate-x-1/2 z-10 text-primary" />
                <span className="relative z-20 text-primary tracking-tighter">dib</span>
              </div>
              <span className="text-6xl md:text-7xl font-black tracking-tighter text-base-content pl-2">gifts</span>
            </div>
          </div>

          <h1 className="text-4xl md:text-6xl font-black font-heading text-base-content mb-6 leading-tight">
            One wishlist every group{' '}
            <span className="text-primary underline decoration-wavy decoration-primary underline-offset-4">
              actually uses
            </span>
            .
          </h1>
          <p className="text-xl md:text-2xl text-base-content/80 mb-10 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
            Share one simple link, let people call dibs, and keep track of who is getting what—without spreadsheets,
            group chat chaos, or surprise duplicate gifts.
          </p>

          <div className="flex flex-col gap-4 justify-center lg:justify-start items-center lg:items-start mb-16">
            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto justify-center lg:justify-start">
              <Link href="/auth/signin" className="btn btn-primary btn-lg btn-3d btn-3d-primary text-lg px-10 h-14 font-bold shadow-primary/40">
                Start Your Wishlist
              </Link>
              <button onClick={scrollToHowItWorks} className="btn btn-lg text-lg gap-2 px-10 h-14 font-bold bg-base-100 text-base-content border-base-300 hover:bg-base-200">
                See How It Works
                <ChevronDown className="w-5 h-5" />
              </button>
            </div>
            <Link href="/auth/signin" aria-label="Already using Dibgifts? Sign in" className="btn btn-ghost btn-sm sm:btn-md">
              Already have an account? <span className="font-semibold">Sign in</span>
            </Link>
          </div>
        </div>

        <div className="hidden lg:flex relative w-full">
          <div className="relative w-full max-w-xl ml-auto">
            <Card className="relative rounded-[36px] border border-white/15 bg-base-100/80 shadow-[0_25px_70px_rgba(8,8,20,0.45)] backdrop-blur overflow-hidden">
              {/* Demo badge */}
              <div className="absolute top-4 right-4 z-10">
                <span className="badge badge-sm badge-outline bg-base-100/80 backdrop-blur-sm text-base-content/60 border-base-content/20">
                  Example
                </span>
              </div>
              <CardContent className="px-8 py-10">
                <div className="mb-8">
                  <p className="text-xs uppercase tracking-[0.35em] text-base-content/50">Wishlist</p>
                  <p className="text-2xl font-black text-base-content">Birthday Wishlist</p>
                </div>

                <div className="space-y-3">
                  {wishlistShowcaseItems.map((item, index) => {
                    const isDibbed = item.status === 'dibbed';
                    const isUserDibbed = dibbedItems.has(index);
                    const isAvailable = item.status === 'available' && !isUserDibbed;

                    return (
                      <div
                        key={item.id}
                        className={`relative overflow-visible rounded-2xl border px-4 py-4 transition-all duration-500 ${
                          isAvailable
                            ? 'border-primary/60 bg-primary/10 shadow-lg shadow-primary/30'
                            : 'border-base-200/40 bg-base-100/90'
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          {/* Item details */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-3 mb-3">
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-base-content">{item.title}</p>
                                <p className="text-sm text-base-content/60">{item.meta}</p>
                              </div>
                              <span className="text-base font-semibold text-base-content">{item.price}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-2 text-base-content/70">
                                <span className="text-xs">
                                  {isUserDibbed ? 'You dibbed this! (Not really)' : isDibbed ? `${item.dibber} dibbed this` : 'Available'}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Dib button UI */}
                          <div className="flex flex-col items-center justify-center">
                            {isDibbed || isUserDibbed ? (
                              <div className="h-20 w-20 rounded bg-success/20 border-2 border-success flex flex-col items-center justify-center gap-1">
                                <Gift className="h-7 w-7 text-success" />
                                <span className="text-xs font-medium text-success">dibbed!</span>
                              </div>
                            ) : (
                              <button
                                ref={(el) => {
                                  if (el) dibButtonRefs.current.set(index, el);
                                }}
                                onClick={() => triggerDibConfetti(index)}
                                className="h-20 w-20 rounded flex flex-col items-center justify-center gap-1 transition-all duration-300 group bg-primary shadow-lg shadow-primary/50 hover:scale-105 cursor-pointer"
                              >
                                <Gift className="h-7 w-7 text-primary-content transition-transform group-hover:scale-110" />
                                <span className="text-xs font-semibold text-primary-content">dib gift</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

              </CardContent>
            </Card>

            <div className="absolute -right-8 top-8 h-28 w-28 rounded-3xl bg-secondary/30 blur-[70px] opacity-70 -z-10" />
            <div className="absolute -left-12 bottom-0 h-32 w-32 rounded-full bg-primary/30 blur-[90px] opacity-60 -z-10" />
          </div>
        </div>
      </div>

      {showConfetti && buttonRect && <DynamicCanvasConfettiEffect variant="confetti-multi" duration={1200} buttonRect={buttonRect} />}
    </section>
  );
};
