'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface TickerNumberProps {
  value: number;
}

export function TickerNumber({ value }: TickerNumberProps) {
  const prevValueRef = useRef(value);
  const [animatingIndices, setAnimatingIndices] = useState<Set<number>>(new Set());
  const formatDigits = useCallback(
    (input: number) => input.toString(),
    []
  );
  const [previousDigits, setPreviousDigits] = useState(() => formatDigits(value).split(''));

  useEffect(() => {
    const prevValue = prevValueRef.current;
    if (value !== prevValue) {
      const prevDigits = formatDigits(prevValue);
      const currentDigits = formatDigits(value);

      const indices = new Set<number>();
      // Compare digits from the end to handle different lengths
      const maxLen = Math.max(prevDigits.length, currentDigits.length);
      for (let i = 0; i < maxLen; i++) {
        if (prevDigits[i] !== currentDigits[i]) {
          indices.add(i);
        }
      }

      setAnimatingIndices(indices);
      setPreviousDigits(prevDigits.split(''));
      prevValueRef.current = value;

      const timer = setTimeout(() => {
        setAnimatingIndices(new Set());
      }, 400);

      return () => clearTimeout(timer);
    }
  }, [value, formatDigits]);

  useEffect(() => {
    setPreviousDigits(formatDigits(prevValueRef.current).split(''));
  }, [formatDigits]);

  const currentDigits = formatDigits(value).split('');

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
