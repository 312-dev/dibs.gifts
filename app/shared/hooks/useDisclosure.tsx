/**
 * useDisclosure hook
 * Replacement for @mantine/hooks useDisclosure
 * Manages boolean state with open/close/toggle handlers
 */

'use client';

import { useState, useCallback } from 'react';

export interface UseDisclosureHandlers {
  open: () => void;
  close: () => void;
  toggle: () => void;
}

export function useDisclosure(
  initialState = false
): [boolean, UseDisclosureHandlers] {
  const [opened, setOpened] = useState(initialState);

  const open = useCallback(() => setOpened(true), []);
  const close = useCallback(() => setOpened(false), []);
  const toggle = useCallback(() => setOpened((prev) => !prev), []);

  return [opened, { open, close, toggle }];
}
