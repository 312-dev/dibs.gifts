import { useState, useEffect, useCallback, useRef } from 'react';

interface UseScrollSpyOptions {
  /**
   * Array of section IDs to observe
   */
  sectionIds: string[];
  /**
   * Offset from the top of the viewport to consider a section "active"
   * Defaults to 100px to account for sticky headers
   */
  offset?: number;
  /**
   * Throttle delay in milliseconds for scroll events
   * Defaults to 100ms
   */
  throttleMs?: number;
}

/**
 * Hook to track which section is currently in view as the user scrolls.
 * Returns the ID of the currently active section.
 */
export function useScrollSpy({
  sectionIds,
  offset = 100,
  throttleMs = 100,
}: UseScrollSpyOptions): string | null {
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const throttleTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isThrottledRef = useRef(false);

  const calculateActiveSection = useCallback(() => {
    if (sectionIds.length === 0) return;

    const scrollY = window.scrollY;
    const viewportHeight = window.innerHeight;

    // Check if we're at the bottom of the page
    const isAtBottom = scrollY + viewportHeight >= document.documentElement.scrollHeight - 10;

    // If at bottom, activate the last section
    if (isAtBottom && sectionIds.length > 0) {
      const lastSectionId = sectionIds[sectionIds.length - 1];
      setActiveSection(lastSectionId);
      return;
    }

    // Find the section that is currently in view
    let currentSection: string | null = null;

    for (const sectionId of sectionIds) {
      const element = document.getElementById(sectionId);
      if (!element) continue;

      const rect = element.getBoundingClientRect();
      const elementTop = rect.top;

      // A section is considered active if its top is above the offset point
      // and it's the closest section to the top that meets this criteria
      if (elementTop <= offset) {
        currentSection = sectionId;
      }
    }

    // If no section is past the offset, use the first visible section
    if (!currentSection && sectionIds.length > 0) {
      for (const sectionId of sectionIds) {
        const element = document.getElementById(sectionId);
        if (element) {
          currentSection = sectionId;
          break;
        }
      }
    }

    setActiveSection(currentSection);
  }, [sectionIds, offset]);

  const handleScroll = useCallback(() => {
    if (isThrottledRef.current) return;

    isThrottledRef.current = true;
    calculateActiveSection();

    throttleTimeoutRef.current = setTimeout(() => {
      isThrottledRef.current = false;
    }, throttleMs);
  }, [calculateActiveSection, throttleMs]);

  useEffect(() => {
    // Calculate initial active section
    calculateActiveSection();

    // Add scroll listener
    window.addEventListener('scroll', handleScroll, { passive: true });

    // Also recalculate on resize
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (throttleTimeoutRef.current) {
        clearTimeout(throttleTimeoutRef.current);
      }
    };
  }, [handleScroll, calculateActiveSection]);

  // Recalculate when section IDs change
  useEffect(() => {
    calculateActiveSection();
  }, [sectionIds, calculateActiveSection]);

  return activeSection;
}
