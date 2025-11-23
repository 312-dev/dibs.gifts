'use client';

import { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { usePageTransition } from '@/lib/hooks/usePageTransition';

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

export function PageTransition({ children, className }: PageTransitionProps) {
  const pathname = usePathname();
  const { direction } = usePageTransition();

  // Determine slide direction based on navigation direction
  const getVariants = () => {
    const slideDistance = 60;

    if (direction === 'left') {
      // Going right in nav order (Dashboard -> Groups): exit left, enter from right
      return {
        initial: { x: slideDistance, opacity: 0 },
        animate: { x: 0, opacity: 1 },
        exit: { x: -slideDistance, opacity: 0 },
      };
    } else if (direction === 'right') {
      // Going left in nav order (Groups -> Dashboard): exit right, enter from left
      return {
        initial: { x: -slideDistance, opacity: 0 },
        animate: { x: 0, opacity: 1 },
        exit: { x: slideDistance, opacity: 0 },
      };
    }

    // Default fade for non-nav transitions
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
    };
  };

  const variants = getVariants();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={variants.initial}
        animate={variants.animate}
        exit={variants.exit}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
