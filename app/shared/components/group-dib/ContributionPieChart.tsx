'use client';

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { Lock, Unlock, AlertCircle } from 'lucide-react';

export interface ContributionPieChartProps {
  /** Total item price */
  totalPrice: number;
  /** Current user's contribution amount */
  yourContribution: number;
  /** Combined total of all other participants */
  othersTotal: number;
  /** Whether current user's contribution is locked (fixed amount) */
  isYourContributionLocked: boolean;
  /** Callback when contribution changes */
  onContributionChange?: (amount: number, isLocked: boolean) => void;
  /** Whether the chart is interactive (can drag/input/toggle lock) */
  isInteractive?: boolean;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Minimum contribution amount */
  minContribution?: number;
}

interface ValidationState {
  isValid: boolean;
  message: string | null;
}

const SIZES = {
  sm: { dimension: 160, strokeWidth: 24, handleRadius: 10, padding: 14 },
  md: { dimension: 200, strokeWidth: 32, handleRadius: 12, padding: 16 },
  lg: { dimension: 260, strokeWidth: 40, handleRadius: 14, padding: 18 },
};

export function ContributionPieChart({
  totalPrice,
  yourContribution,
  othersTotal,
  isYourContributionLocked,
  onContributionChange,
  isInteractive = true,
  size = 'md',
  minContribution = 1,
}: ContributionPieChartProps) {
  const [inputValue, setInputValue] = useState(yourContribution.toFixed(2));
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragAmount, setDragAmount] = useState(yourContribution);

  const svgRef = useRef<SVGSVGElement>(null);
  const handleRef = useRef<SVGGElement>(null);

  const sizeConfig = SIZES[size];
  const { dimension, strokeWidth, handleRadius, padding } = sizeConfig;

  // Total SVG size includes padding for the handle
  const svgSize = dimension + padding * 2;

  // Calculate max contribution
  const maxContribution = Math.max(minContribution, totalPrice - othersTotal);

  // Use drag amount while dragging, otherwise use prop
  const displayAmount = isDragging ? dragAmount : yourContribution;

  // Validate the current amount and provide feedback
  const validation = useMemo((): ValidationState => {
    const amount = isDragging ? dragAmount : yourContribution;

    if (amount < minContribution) {
      return {
        isValid: false,
        message: `Minimum contribution is $${minContribution.toFixed(2)}`,
      };
    }

    if (amount > maxContribution) {
      const excess = amount - maxContribution;
      return {
        isValid: false,
        message: `Exceeds available by $${excess.toFixed(2)}`,
      };
    }

    return { isValid: true, message: null };
  }, [isDragging, dragAmount, yourContribution, minContribution, maxContribution]);

  // Calculate available amount
  const available = Math.max(0, totalPrice - displayAmount - othersTotal);

  // Calculate percentages
  const yourPercent = totalPrice > 0 ? (displayAmount / totalPrice) * 100 : 0;
  const othersPercent = totalPrice > 0 ? (othersTotal / totalPrice) * 100 : 0;
  const availablePercent = totalPrice > 0 ? (available / totalPrice) * 100 : 0;

  // SVG calculations - center is offset by padding
  const center = svgSize / 2;
  const radius = (dimension - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Calculate stroke dash arrays for each segment
  const yourDash = (yourPercent / 100) * circumference;
  const othersDash = (othersPercent / 100) * circumference;
  const availableDash = (availablePercent / 100) * circumference;

  // Calculate offsets
  const yourOffset = 0;
  const othersOffset = -yourDash;
  const availableOffset = -(yourDash + othersDash);

  // Calculate handle position (at the end of "your" segment)
  // Angle is measured from top (12 o'clock), going clockwise
  const yourEndAngle = (yourPercent / 100) * 2 * Math.PI;
  // Position handle on the OUTER edge of the donut
  const outerRadius = radius + strokeWidth / 2;
  const handleX = center + outerRadius * Math.sin(yourEndAngle);
  const handleY = center - outerRadius * Math.cos(yourEndAngle);

  // Sync input value with prop/drag changes
  useEffect(() => {
    if (!isInputFocused) {
      setInputValue(displayAmount.toFixed(2));
    }
  }, [displayAmount, isInputFocused]);

  // Convert pointer position to contribution amount (unclamped for drag feedback)
  const pointerToAmount = useCallback((clientX: number, clientY: number, clamp = false): number => {
    if (!svgRef.current) return displayAmount;

    const rect = svgRef.current.getBoundingClientRect();
    const x = clientX - rect.left - center;
    const y = clientY - rect.top - center;

    // Calculate angle from center (0 = top, clockwise)
    let angle = Math.atan2(x, -y);
    if (angle < 0) angle += 2 * Math.PI;

    // Convert angle to percentage (0 to 1)
    const percent = angle / (2 * Math.PI);

    // Convert to amount
    const amount = percent * totalPrice;

    // Only clamp if requested (for final commit)
    if (clamp) {
      return Math.max(minContribution, Math.min(maxContribution, amount));
    }

    // During drag, allow slightly out of bounds for visual feedback
    // but still limit to reasonable range (0 to totalPrice)
    return Math.max(0, Math.min(totalPrice, amount));
  }, [center, totalPrice, minContribution, maxContribution, displayAmount]);

  // Drag handlers - using pointer events for cross-platform support (mouse + touch)
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (!isInteractive) return;

    e.preventDefault();
    e.stopPropagation();

    // Set pointer capture on the SVG element for better mobile support
    // This ensures we receive pointer events even if finger moves off the handle
    if (svgRef.current) {
      svgRef.current.setPointerCapture(e.pointerId);
    }

    setIsDragging(true);
    const amount = pointerToAmount(e.clientX, e.clientY);
    setDragAmount(amount);
    setInputValue(amount.toFixed(2));
  }, [isInteractive, pointerToAmount]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging) return;

    e.preventDefault(); // Prevent scrolling on mobile while dragging

    const amount = pointerToAmount(e.clientX, e.clientY);
    setDragAmount(amount);
    setInputValue(amount.toFixed(2));
  }, [isDragging, pointerToAmount]);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (!isDragging) return;

    // Release pointer capture
    if (svgRef.current && svgRef.current.hasPointerCapture(e.pointerId)) {
      svgRef.current.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);

    // Clamp to valid range before committing
    const clampedAmount = Math.max(minContribution, Math.min(maxContribution, dragAmount));

    // Update local state with clamped value
    setDragAmount(clampedAmount);
    setInputValue(clampedAmount.toFixed(2));

    // Commit the change - lock the contribution when dragging
    if (onContributionChange) {
      onContributionChange(clampedAmount, true);
    }
  }, [isDragging, dragAmount, minContribution, maxContribution, onContributionChange]);

  // Cancel drag on pointer cancel (e.g., system gesture takes over)
  const handlePointerCancel = useCallback((e: React.PointerEvent) => {
    if (!isDragging) return;

    if (svgRef.current && svgRef.current.hasPointerCapture(e.pointerId)) {
      svgRef.current.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    // Reset to the committed value
    setDragAmount(yourContribution);
    setInputValue(yourContribution.toFixed(2));
  }, [isDragging, yourContribution]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleInputBlur = useCallback(() => {
    setIsInputFocused(false);
    const numValue = parseFloat(inputValue);
    if (!isNaN(numValue)) {
      const clampedValue = Math.max(minContribution, Math.min(maxContribution, numValue));
      setInputValue(clampedValue.toFixed(2));
      if (onContributionChange) {
        onContributionChange(clampedValue, isYourContributionLocked);
      }
    } else {
      setInputValue(yourContribution.toFixed(2));
    }
  }, [inputValue, minContribution, maxContribution, onContributionChange, isYourContributionLocked, yourContribution]);

  const handleInputFocus = () => {
    setIsInputFocused(true);
  };

  const handleLockToggle = () => {
    if (onContributionChange) {
      onContributionChange(yourContribution, !isYourContributionLocked);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Donut Chart */}
      <div className="relative" style={{ width: svgSize, height: svgSize }}>
        <svg
          ref={svgRef}
          width={svgSize}
          height={svgSize}
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className={`${isInteractive ? 'cursor-pointer' : ''} select-none`}
          style={{ touchAction: 'none', WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onPointerCancel={handlePointerCancel}
        >
          {/* Background circle */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            className="stroke-base-200"
            strokeWidth={strokeWidth}
          />

          {/* Available segment (gray) - drawn first (bottom layer) */}
          {available > 0.01 && (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              className="stroke-base-300"
              strokeWidth={strokeWidth}
              strokeDasharray={`${availableDash} ${circumference}`}
              strokeDashoffset={availableOffset}
              strokeLinecap="butt"
              transform={`rotate(-90 ${center} ${center})`}
            />
          )}

          {/* Others segment (secondary) */}
          {othersTotal > 0.01 && (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              className="stroke-secondary"
              strokeWidth={strokeWidth}
              strokeDasharray={`${othersDash} ${circumference}`}
              strokeDashoffset={othersOffset}
              strokeLinecap="butt"
              transform={`rotate(-90 ${center} ${center})`}
            />
          )}

          {/* Your segment (primary, or error when invalid) */}
          {displayAmount > 0.01 && (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              className={!validation.isValid ? 'stroke-error' : 'stroke-primary'}
              strokeWidth={strokeWidth}
              strokeDasharray={`${yourDash} ${circumference}`}
              strokeDashoffset={yourOffset}
              strokeLinecap="butt"
              transform={`rotate(-90 ${center} ${center})`}
            />
          )}

          {/* Draggable handle */}
          {isInteractive && (
            <g
              ref={handleRef}
              onPointerDown={handlePointerDown}
              className="cursor-grab active:cursor-grabbing"
              style={{ touchAction: 'none' }}
            >
              {/* Extra large invisible hit area for mobile (44px minimum touch target) */}
              <circle
                cx={handleX}
                cy={handleY}
                r={Math.max(handleRadius * 2.5, 22)}
                fill="transparent"
              />
              {/* Outer ring */}
              <circle
                cx={handleX}
                cy={handleY}
                r={handleRadius}
                className={`fill-base-100 ${
                  !validation.isValid
                    ? 'stroke-error'
                    : 'stroke-primary'
                } ${isDragging ? 'stroke-[3px]' : 'stroke-2'}`}
              />
              {/* Inner dot */}
              <circle
                cx={handleX}
                cy={handleY}
                r={handleRadius * 0.4}
                className={!validation.isValid ? 'fill-error' : 'fill-primary'}
              />
            </g>
          )}
        </svg>

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-xs text-base-content/50">Total</span>
          <span className="text-xl font-bold text-base-content">
            ${totalPrice.toFixed(0)}
          </span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm justify-center max-w-[280px]">
        {displayAmount > 0 && (
          <div className="flex items-center gap-2">
            <span className={`w-3 h-3 rounded-full shrink-0 ${!validation.isValid ? 'bg-error' : 'bg-primary'}`} />
            <span className={!validation.isValid ? 'text-error' : 'text-base-content'}>
              You: ${displayAmount.toFixed(2)}
              <span className={`ml-1 ${!validation.isValid ? 'text-error/60' : 'text-base-content/60'}`}>({Math.round(yourPercent)}%)</span>
            </span>
          </div>
        )}
        {othersTotal > 0 && (
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-secondary shrink-0" />
            <span className="text-base-content">
              Others: ${othersTotal.toFixed(2)}
              <span className="text-base-content/60 ml-1">({Math.round(othersPercent)}%)</span>
            </span>
          </div>
        )}
        {available > 0 && (
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-base-300 shrink-0" />
            <span className="text-base-content">
              Available: ${available.toFixed(2)}
              <span className="text-base-content/60 ml-1">({Math.round(availablePercent)}%)</span>
            </span>
          </div>
        )}
      </div>

      {/* Validation error message */}
      {!validation.isValid && validation.message && (
        <div className="flex items-center gap-2 text-error text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validation.message}</span>
        </div>
      )}

      {/* Input controls */}
      {isInteractive && (
        <div className="flex flex-col items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="join">
              <span className={`join-item btn btn-sm btn-disabled px-2 ${!validation.isValid ? 'border-error' : ''}`}>$</span>
              <input
                type="number"
                className={`join-item input input-sm input-bordered w-24 text-center font-mono ${!validation.isValid ? 'input-error' : ''}`}
                value={inputValue}
                onChange={handleInputChange}
                onBlur={handleInputBlur}
                onFocus={handleInputFocus}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                step="0.01"
                min={minContribution}
                max={maxContribution}
              />
            </div>
            <button
              type="button"
              className={`btn btn-sm gap-1.5 ${isYourContributionLocked ? 'btn-primary' : 'btn-ghost border-base-300'}`}
              onClick={handleLockToggle}
            >
              {isYourContributionLocked ? (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Fixed</span>
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4" />
                  <span>Split</span>
                </>
              )}
            </button>
          </div>
          {/* Lock explanation */}
          <p className="text-xs text-base-content/60 text-center max-w-[260px]">
            {isYourContributionLocked
              ? 'Your amount is fixed and won\'t change when others join.'
              : 'Your share will adjust automatically as others contribute.'}
          </p>
        </div>
      )}
    </div>
  );
}
