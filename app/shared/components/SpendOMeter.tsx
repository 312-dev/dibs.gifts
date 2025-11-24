'use client';

import React, { useMemo } from 'react';
import { Card, CardContent } from '@/shared/ui';

interface SpendOMeterProps {
  totalSpent: number;
  spendLimit: number;
  recipientName: string;
  itemsClaimed: number;
  compact?: boolean;
}

export const SpendOMeter = React.memo(function SpendOMeter({
  totalSpent: totalSpentProp,
  spendLimit: spendLimitProp,
  recipientName,
  itemsClaimed,
  compact = false,
}: SpendOMeterProps) {
  // Ensure numeric values
  const totalSpent = Number(totalSpentProp) || 0;
  const spendLimit = Number(spendLimitProp) || 0;

  const percentage = useMemo(() => {
    if (spendLimit <= 0) return 0;
    return Math.min((totalSpent / spendLimit) * 100, 100);
  }, [totalSpent, spendLimit]);

  const remaining = useMemo(() => {
    return Math.max(spendLimit - totalSpent, 0);
  }, [totalSpent, spendLimit]);

  const getColorZone = (pct: number): { color: string; label: string } => {
    if (pct >= 90) return { color: 'oklch(var(--er))', label: 'Over Budget' };
    if (pct >= 75) return { color: 'oklch(var(--wa))', label: 'Warning' };
    if (pct >= 50) return { color: 'oklch(var(--in))', label: 'Caution' };
    return { color: 'oklch(var(--su))', label: 'Safe' };
  };

  const zone = getColorZone(percentage);
  const isOverBudget = totalSpent > spendLimit;

  // SVG Gauge Configuration
  const size = compact ? 200 : 300;
  const strokeWidth = compact ? 20 : 30;
  const radius = (size - strokeWidth) / 2;
  const circumference = Math.PI * radius; // Half circle
  const offset = circumference - (percentage / 100) * circumference;

  // Needle calculation
  const needleAngle = -180 + (percentage / 100) * 180; // -180 to 0 degrees

  if (compact) {
    // Compact horizontal bar version
    return (
      <Card className="border-base-300">
        <CardContent className="p-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium">
                Your Spending on {recipientName}&apos;s Wishlist
              </div>
              <div className="text-sm font-bold">
                ${totalSpent.toFixed(2)} / ${spendLimit.toFixed(2)}
              </div>
            </div>
            <div className="bg-base-200 h-3 w-full overflow-hidden rounded-full">
              <div
                className="h-full rounded-full transition-[width,background-color] duration-300 ease-out"
                style={{
                  width: `${Math.min(percentage, 100)}%`,
                  backgroundColor: zone.color,
                }}
              />
            </div>
            <div className="text-base-content/60 flex items-center justify-between text-xs">
              <span>{itemsClaimed} items claimed</span>
              <span>{isOverBudget ? 'Over budget!' : `$${remaining.toFixed(2)} remaining`}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Full gauge version
  return (
    <Card className="border-base-300">
      <CardContent className="p-6">
        <div className="flex flex-col items-center space-y-4">
          <div className="text-center">
            <h3 className="text-lg font-semibold">
              Your Spending on {recipientName}&apos;s Wishlist
            </h3>
            <p className="text-base-content/60 text-sm">{zone.label} Zone</p>
          </div>

          {/* SVG Gauge */}
          <div className="relative" style={{ width: size, height: size / 2 + 40 }}>
            <svg
              width={size}
              height={size / 2 + 40}
              className="transform"
              style={{ overflow: 'visible' }}
            >
              {/* Background arc */}
              <path
                d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${
                  size - strokeWidth / 2
                } ${size / 2}`}
                fill="none"
                stroke="#e5e7eb"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
              />


              {/* Progress arc */}
              <path
                d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${
                  size - strokeWidth / 2
                } ${size / 2}`}
                fill="none"
                stroke={zone.color}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className="transition-[stroke-dashoffset,stroke] duration-300 ease-out"
              />

              {/* Needle */}
              <g
                transform={`translate(${size / 2}, ${size / 2})`}
                className="transition-transform duration-300 ease-out"
                style={{ transformOrigin: 'center' }}
              >
                <line
                  x1="0"
                  y1="0"
                  x2={radius - strokeWidth / 2}
                  y2="0"
                  stroke="#1f2937"
                  strokeWidth="3"
                  strokeLinecap="round"
                  transform={`rotate(${needleAngle})`}
                />
                <circle cx="0" cy="0" r="8" fill="#1f2937" />
                <circle cx="0" cy="0" r="4" fill="#ffffff" />
              </g>
            </svg>

            {/* Center text display */}
            <div
              className="absolute inset-0 flex flex-col items-center justify-end pb-2"
              style={{ top: size / 2 - 60 }}
            >
              <div className="text-3xl font-bold">${totalSpent.toFixed(2)}</div>
              <div className="text-base-content/60 text-sm">of ${spendLimit.toFixed(2)}</div>
              <div className="mt-1 text-lg font-semibold" style={{ color: zone.color }}>
                {percentage.toFixed(0)}% of budget
              </div>
            </div>
          </div>

          {/* Bottom stats */}
          <div className="flex w-full items-center justify-between text-sm">
            <span className="text-base-content/60">
              {itemsClaimed} {itemsClaimed === 1 ? 'item' : 'items'} claimed
            </span>
            <span
              className={isOverBudget ? 'text-error font-semibold' : 'text-base-content/60'}
            >
              {isOverBudget ? (
                <>Over budget by ${(totalSpent - spendLimit).toFixed(2)}!</>
              ) : (
                <>${remaining.toFixed(2)} remaining</>
              )}
            </span>
          </div>

          {/* View breakdown button placeholder */}
          {/* <Button variant="outline" size="sm" className="w-full">
            View Breakdown
          </Button> */}
        </div>
      </CardContent>
    </Card>
  );
});
