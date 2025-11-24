import { useEffect, useRef, useState, useCallback } from 'react';
import { useDebounce } from './useDebounce';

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
  const debouncedData = useDebounce(data, delay);
  const updateCount = useRef(0);
  const onSaveRef = useRef(onSave);
  const dataRef = useRef(data);

  // Keep refs up to date
  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  // Track serialized data to avoid double JSON.stringify on comparison
  const lastSavedDataJson = useRef<string | null>(null);

  // Internal save function
  const performSave = useCallback(async (dataToSave: T) => {
    // Skip if data hasn't changed from last save (single stringify, compare to cached)
    const dataJson = JSON.stringify(dataToSave);
    if (dataJson === lastSavedDataJson.current) {
      return;
    }

    setStatus('saving');
    setError(null);

    try {
      await onSaveRef.current(dataToSave);
      lastSavedDataJson.current = dataJson;
      setStatus('saved');

      // Reset to idle after 2 seconds
      setTimeout(() => {
        setStatus('idle');
      }, 2000);
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Failed to save');
    }
  }, []);

  // Manual save function - triggers immediate save with current data
  const saveNow = useCallback(() => {
    if (!enabled || status === 'saving') return;
    performSave(dataRef.current);
  }, [enabled, status, performSave]);

  useEffect(() => {
    // Skip if not enabled
    if (!enabled) {
      return;
    }

    // Skip first 2 updates (mount + initial data load)
    if (updateCount.current < 2) {
      lastSavedDataJson.current = JSON.stringify(debouncedData);
      updateCount.current++;
      return;
    }

    performSave(debouncedData);
    // We intentionally use debouncedData instead of data to avoid triggering on every change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedData, enabled]);

  return { status, error, saveNow };
}
