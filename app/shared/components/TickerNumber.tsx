'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

interface TickerNumberProps {
  value: number;
}

// Convert number to array of digit strings (memoized per value)
function toDigitArray(num: number): string[] {
  return String(num).split('');
}

export function TickerNumber({ value }: TickerNumberProps) {
  const prevValueRef = useRef(value);
  const [animatingIndices, setAnimatingIndices] = useState<Set<number>>(new Set());
  const [previousDigits, setPreviousDigits] = useState(() => toDigitArray(value));

  // Memoize current digits to avoid recalculating on every render
  const currentDigits = useMemo(() => toDigitArray(value), [value]);

  useEffect(() => {
    const prevValue = prevValueRef.current;
    if (value !== prevValue) {
      const prevDigitArray = toDigitArray(prevValue);
      const currDigitArray = currentDigits;

      const indices = new Set<number>();
      // Compare digits from the end to handle different lengths
      const maxLen = Math.max(prevDigitArray.length, currDigitArray.length);
      for (let i = 0; i < maxLen; i++) {
        if (prevDigitArray[i] !== currDigitArray[i]) {
          indices.add(i);
        }
      }

      setAnimatingIndices(indices);
      setPreviousDigits(prevDigitArray);
      prevValueRef.current = value;

      const timer = setTimeout(() => {
        setAnimatingIndices(new Set());
      }, 400);

      return () => clearTimeout(timer);
    }
  }, [value, currentDigits]);

  return (
    <>
      <span className="inline-flex overflow-visible">
        {currentDigits.map((digit, index) => {
          const prevDigit = previousDigits[index];
          const isAnimating = animatingIndices.has(index);

          return (
            <span
              key={`digit-${index}`}
              className="relative inline-block leading-none overflow-visible"
              style={{
                width: '1ch',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <span
                className={`block leading-none ${isAnimating ? 'animate-ticker-out' : ''}`}
                style={{
                  visibility: isAnimating ? 'hidden' : 'visible',
                }}
              >
                {digit}
              </span>
              {isAnimating && (
                <span
                  className="absolute top-0 left-0 block leading-none animate-ticker-in"
                  style={{
                    width: '1ch',
                  }}
                >
                  {prevDigit}
                </span>
              )}
            </span>
          );
        })}
      </span>
      <style jsx>{`
        @keyframes ticker-out {
          0% {
            opacity: 1;
            transform: translateY(0);
          }
          100% {
            opacity: 0;
            transform: translateY(-1em);
          }
        }

        @keyframes ticker-in {
          0% {
            opacity: 0;
            transform: translateY(1em);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        :global(.animate-ticker-out) {
          animation: ticker-out 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards !important;
        }

        :global(.animate-ticker-in) {
          animation: ticker-in 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards !important;
        }
      `}</style>
    </>
  );
}
