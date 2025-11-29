'use client';

/**
 * Detects if the current device is a desktop computer (vs mobile/tablet).
 * Uses screen width and touch capability to determine device type.
 *
 * @returns true if desktop (>= 1024px width and no touch), false otherwise
 */
export function isDesktop(): boolean {
  if (typeof window === 'undefined') return false;

  // Check screen width (>= 1024px = lg breakpoint in Tailwind)
  const hasDesktopWidth = window.innerWidth >= 1024;

  // Check if device has touch (mobile/tablet indicator)
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  return hasDesktopWidth && !hasTouch;
}

/**
 * Checks if the browser supports the BroadcastChannel API.
 * Required for cross-window communication.
 *
 * @returns true if BroadcastChannel is supported, false otherwise
 */
export function supportsBroadcastChannel(): boolean {
  if (typeof window === 'undefined') return false;
  return 'BroadcastChannel' in window;
}

/**
 * Determines if the popup button should be shown to the user.
 * Combines desktop detection and BroadcastChannel support checks.
 *
 * @returns true if feature is supported and should be shown, false otherwise
 */
export function shouldShowPopupButton(): boolean {
  return isDesktop() && supportsBroadcastChannel();
}
