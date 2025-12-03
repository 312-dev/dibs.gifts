import { useEffect, useRef, useState, useCallback } from 'react';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface UseAutoSaveOptions<T> {
  data: T;
  onSave: (data: T) => Promise<void>;
  delay?: number;
  enabled?: boolean;
}

export function useAutoSave<T>({
  data,
  onSave,
  delay = 1000,
  enabled = true,
}: UseAutoSaveOptions<T>) {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  // Refs for stable references
  const onSaveRef = useRef(onSave);
  const dataRef = useRef(data);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitializedRef = useRef(false);
  const isSavingRef = useRef(false);
  const statusTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track serialized data for change detection
  const lastSavedDataJson = useRef<string | null>(null);
  const currentDataJson = useRef<string>(JSON.stringify(data));

  // Keep refs up to date synchronously (no useEffect needed)
  onSaveRef.current = onSave;
  dataRef.current = data;
  currentDataJson.current = JSON.stringify(data);

  // Internal save function
  const performSave = useCallback(async (dataToSave: T, dataJson: string) => {
    // Skip if data hasn't changed from last save
    if (dataJson === lastSavedDataJson.current) {
      return;
    }

    // Prevent concurrent saves
    if (isSavingRef.current) {
      return;
    }

    isSavingRef.current = true;
    setStatus('saving');
    setError(null);

    try {
      await onSaveRef.current(dataToSave);
      lastSavedDataJson.current = dataJson;
      setStatus('saved');

      // Clear any pending status reset
      if (statusTimeoutRef.current) {
        clearTimeout(statusTimeoutRef.current);
      }

      // Reset to idle after 2 seconds
      statusTimeoutRef.current = setTimeout(() => {
        setStatus('idle');
      }, 2000);
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      isSavingRef.current = false;
    }
  }, []);

  // Manual save function - triggers immediate save with current data
  const saveNow = useCallback(() => {
    if (!enabled || isSavingRef.current) return;

    // Clear any pending debounced save
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    performSave(dataRef.current, currentDataJson.current);
  }, [enabled, performSave]);

  // Debounced auto-save effect
  useEffect(() => {
    // Skip if not enabled
    if (!enabled) {
      return;
    }

    const dataJson = JSON.stringify(data);

    // On first render, just store the initial data without saving
    if (!isInitializedRef.current) {
      lastSavedDataJson.current = dataJson;
      isInitializedRef.current = true;
      return;
    }

    // Skip if data hasn't changed
    if (dataJson === lastSavedDataJson.current) {
      return;
    }

    // Clear any pending timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Schedule the save
    timeoutRef.current = setTimeout(() => {
      performSave(data, dataJson);
    }, delay);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [data, delay, enabled, performSave]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (statusTimeoutRef.current) {
        clearTimeout(statusTimeoutRef.current);
      }
    };
  }, []);

  return { status, error, saveNow };
}
