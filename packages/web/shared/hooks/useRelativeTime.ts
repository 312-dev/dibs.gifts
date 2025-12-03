'use client';

import { useState, useEffect } from 'react';

/**
 * Formats a date as a relative time string (e.g., "5 secs ago", "2 mins ago", "1 hour ago")
 */
function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);

  if (diffSecs < 5) {
    return 'just now';
  }

  if (diffSecs < 60) {
    return `${diffSecs} sec${diffSecs === 1 ? '' : 's'} ago`;
  }

  const diffMins = Math.floor(diffSecs / 60);
  if (diffMins < 60) {
    return `${diffMins} min${diffMins === 1 ? '' : 's'} ago`;
  }

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
}

/**
 * Returns the appropriate update interval based on how old the time is
 */
function getUpdateInterval(date: Date): number {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);

  // Update every second for the first minute
  if (diffSecs < 60) {
    return 1000;
  }

  // Update every 30 seconds for the first hour
  if (diffSecs < 3600) {
    return 30000;
  }

  // Update every minute after that
  return 60000;
}

/**
 * Hook that returns a dynamically updating relative time string
 * @param date - The date to format, or null to return null
 * @returns A relative time string that updates automatically, or null if no date provided
 */
export function useRelativeTime(date: Date | null): string | null {
  const [relativeTime, setRelativeTime] = useState<string | null>(
    date ? formatRelativeTime(date) : null
  );

  useEffect(() => {
    if (!date) {
      setRelativeTime(null);
      return;
    }

    // Initial update
    setRelativeTime(formatRelativeTime(date));

    // Set up dynamic interval that adjusts based on how old the time is
    let timeoutId: NodeJS.Timeout;

    const scheduleUpdate = () => {
      const interval = getUpdateInterval(date);
      timeoutId = setTimeout(() => {
        setRelativeTime(formatRelativeTime(date));
        scheduleUpdate();
      }, interval);
    };

    scheduleUpdate();

    return () => {
      clearTimeout(timeoutId);
    };
  }, [date]);

  return relativeTime;
}
