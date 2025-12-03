import { useState, useEffect, useRef, useCallback } from 'react';

interface UseScrollSpyOptions {
  /**
   * Array of section IDs to observe
   */
  sectionIds: string[];
  /**
   * Offset from top of viewport to consider a section "active"
   * Defaults to 200px to account for sticky headers
   */
  offset?: number;
}

/**
 * Hook to track which section is currently in view as the user scrolls.
 * Returns the ID of the currently active section.
 */
export function useScrollSpy({
  sectionIds,
  offset = 200,
}: UseScrollSpyOptions): string | null {
  const [activeSection, setActiveSection] = useState<string | null>(
    sectionIds.length > 0 ? sectionIds[0] : null
  );
  const rafRef = useRef<number | null>(null);

  const updateActiveSection = useCallback(() => {
    if (sectionIds.length === 0) return;

    const scrollY = window.scrollY;
    const viewportHeight = window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;

    // Check if we're at the bottom of the page
    if (scrollY + viewportHeight >= docHeight - 50) {
      setActiveSection(sectionIds[sectionIds.length - 1]);
      return;
    }

    // Find the section whose top is closest to (but above) the offset line
    let active: string | null = sectionIds[0];

    for (const sectionId of sectionIds) {
      const element = document.getElementById(sectionId);
      if (!element) continue;

      const rect = element.getBoundingClientRect();

      // If the section's top is above the offset point, it's a candidate
      if (rect.top <= offset) {
        active = sectionId;
      } else {
        // Once we find a section below the offset, stop
        // (sections are in document order)
        break;
      }
    }

    setActiveSection(active);
  }, [sectionIds, offset]);

  const handleScroll = useCallback(() => {
    // Use RAF for smooth updates without hammering the main thread
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(updateActiveSection);
  }, [updateActiveSection]);

  useEffect(() => {
    // Calculate initial active section
    updateActiveSection();

    // Add scroll listener
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [handleScroll, updateActiveSection]);

  return activeSection;
}
