'use client';

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';

export interface ContributionPieChartProps {
  /** Total item price */
  totalPrice: number;
  /** Current user's contribution amount */
  yourContribution: number;
  /** Combined total of all other participants */
  othersTotal: number;
  /** Callback when contribution changes */
  onContributionChange?: (amount: number) => void;
  /** Callback when validation error occurs */
  onValidationError?: (message: string | null) => void;
  /** Whether the chart is interactive (can drag/input) */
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

// Snap points for quarter percentages
const SNAP_POINTS = [25, 50, 75, 100];
const SNAP_THRESHOLD = 3; // snap when within 3% of a point

const snapPercent = (percent: number): number => {
  for (const snap of SNAP_POINTS) {
    if (Math.abs(percent - snap) <= SNAP_THRESHOLD) {
      return snap;
    }
  }
  return percent;
};

export function ContributionPieChart({
  totalPrice,
  yourContribution,
  othersTotal,
  onContributionChange,
  onValidationError,
  isInteractive = true,
  size = 'md',
  minContribution = 1,
}: ContributionPieChartProps) {
  const [inputValue, setInputValue] = useState(Math.round(yourContribution).toString());
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragAmount, setDragAmount] = useState(yourContribution);

  const svgRef = useRef<SVGSVGElement>(null);
  const handleRef = useRef<SVGGElement>(null);

  const sizeConfig = SIZES[size];
  const { dimension, strokeWidth, handleRadius, padding } = sizeConfig;

  // Total SVG size includes padding for the handle
  const svgSize = dimension + padding * 2;

  // Max contribution is the full price (you can cover everything if you want)
  const maxContribution = totalPrice;

  // Use drag amount while dragging, otherwise use prop
  const displayAmount = isDragging ? dragAmount : yourContribution;

  // Validate the current amount and provide feedback
  const validation = useMemo((): ValidationState => {
    const amount = isDragging ? dragAmount : yourContribution;

    if (amount < minContribution) {
      return {
        isValid: false,
        message: `Can't go below your fair share ($${Math.round(minContribution)})`,
      };
    }

    if (amount > totalPrice) {
      return {
        isValid: false,
        message: `Can't exceed the total price ($${Math.round(totalPrice)})`,
      };
    }

    return { isValid: true, message: null };
  }, [isDragging, dragAmount, yourContribution, minContribution, totalPrice]);

  // Notify parent of validation errors
  useEffect(() => {
    if (onValidationError) {
      onValidationError(validation.message);
    }
  }, [validation.message, onValidationError]);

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
      setInputValue(Math.round(displayAmount).toString());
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

    // Convert angle to percentage (0 to 100)
    const rawPercent = (angle / (2 * Math.PI)) * 100;

    // Apply snap to quarter percentages
    const snappedPercent = snapPercent(rawPercent);

    // Convert to amount
    const amount = (snappedPercent / 100) * totalPrice;

    // Only clamp if requested (for final commit)
    if (clamp) {
      return Math.max(minContribution, Math.min(maxContribution, amount));
    }

    // During drag, allow slightly out of bounds for visual feedback
    // but still limit to reasonable range (0 to totalPrice)
    return Math.max(0, Math.min(totalPrice, amount));
  }, [center, totalPrice, minContribution, maxContribution, displayAmount]);

  // Drag handlers - using pointer events for cross-platform support (mouse + touch)
  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging) return;

    e.preventDefault(); // Prevent scrolling on mobile while dragging

    const amount = pointerToAmount(e.clientX, e.clientY);
    setDragAmount(amount);
    setInputValue(Math.round(amount).toString());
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
    setInputValue(Math.round(clampedAmount).toString());

    // Commit the change
    if (onContributionChange) {
      onContributionChange(Math.round(clampedAmount));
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
    setInputValue(Math.round(yourContribution).toString());
  }, [isDragging, yourContribution]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);

    // Update pie chart and call callback in real-time
    const numValue = parseInt(value, 10);
    if (!isNaN(numValue) && numValue >= 0) {
      if (onContributionChange) {
        onContributionChange(numValue);
      }
    }
  }, [onContributionChange]);

  const handleInputBlur = useCallback(() => {
    setIsInputFocused(false);
    const numValue = parseInt(inputValue, 10);
    if (!isNaN(numValue)) {
      const clampedValue = Math.max(minContribution, Math.min(maxContribution, numValue));
      setInputValue(Math.round(clampedValue).toString());
      if (onContributionChange) {
        onContributionChange(Math.round(clampedValue));
      }
    } else {
      setInputValue(Math.round(yourContribution).toString());
    }
  }, [inputValue, minContribution, maxContribution, onContributionChange, yourContribution]);

  const handleInputFocus = () => {
    setIsInputFocused(true);
  };

  // Handle tap on chart to move scrubber to that position and start dragging
  const handleChartTap = useCallback((e: React.PointerEvent) => {
    if (!isInteractive) return;

    e.preventDefault();

    // Set pointer capture for drag support
    if (svgRef.current) {
      svgRef.current.setPointerCapture(e.pointerId);
    }

    // Calculate amount from tap position
    const amount = pointerToAmount(e.clientX, e.clientY, false);
    const roundedAmount = Math.round(amount);

    // Start dragging
    setIsDragging(true);
    setDragAmount(roundedAmount);
    setInputValue(roundedAmount.toString());

    // Update in real-time
    if (onContributionChange) {
      onContributionChange(roundedAmount);
    }
  }, [isInteractive, pointerToAmount, onContributionChange]);

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Donut Chart */}
      <div className="relative overflow-visible group" style={{ width: svgSize, height: svgSize }}>
        <svg
          ref={svgRef}
          width={svgSize}
          height={svgSize}
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className={`${isInteractive ? 'cursor-pointer' : ''} select-none`}
          style={{ touchAction: 'none', WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
          onPointerDown={handleChartTap}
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

          {/* Your segment (always primary color) */}
          {displayAmount > 0.01 && (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              className="stroke-primary"
              strokeWidth={strokeWidth}
              strokeDasharray={`${yourDash} ${circumference}`}
              strokeDashoffset={yourOffset}
              strokeLinecap="butt"
              transform={`rotate(-90 ${center} ${center})`}
            />
          )}

          {/* Accent line at end of your segment - runs radially inside the ring */}
          {(() => {
            // Calculate line position perpendicular to the circle at the end of your segment
            const innerRadius = radius - strokeWidth / 2;
            const lineInnerX = center + innerRadius * Math.sin(yourEndAngle);
            const lineInnerY = center - innerRadius * Math.cos(yourEndAngle);
            const lineOuterX = center + outerRadius * Math.sin(yourEndAngle);
            const lineOuterY = center - outerRadius * Math.cos(yourEndAngle);

            return (
              <line
                x1={lineInnerX}
                y1={lineInnerY}
                x2={lineOuterX}
                y2={lineOuterY}
                className="stroke-base-100"
                strokeWidth={2}
              />
            );
          })()}

          {/* Draggable handle - shown always, muted when not interactive but still shows grab cursor */}
          <g
            ref={handleRef}
            className="cursor-grab active:cursor-grabbing"
            style={{ touchAction: 'none' }}
          >
            {/* Extra large invisible hit area for mobile (44px minimum touch target) */}
            {isInteractive && (
              <circle
                cx={handleX}
                cy={handleY}
                r={Math.max(handleRadius * 2.5, 22)}
                fill="transparent"
              />
            )}
            {/* Outer ring */}
            <circle
              cx={handleX}
              cy={handleY}
              r={handleRadius}
              className={`fill-base-100 ${
                !isInteractive
                  ? 'stroke-base-300'
                  : !validation.isValid
                    ? 'stroke-error'
                    : 'stroke-primary'
              } ${isDragging ? 'stroke-[3px]' : 'stroke-2'}`}
            />
            {/* Inner dot */}
            <circle
              cx={handleX}
              cy={handleY}
              r={handleRadius * 0.4}
              className={!isInteractive ? 'fill-base-300' : !validation.isValid ? 'fill-error' : 'fill-primary'}
            />
          </g>

        </svg>

        {/* Tooltip for disabled handle - positioned near the handle */}
        {!isInteractive && (
          <div
            className="absolute pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity bg-base-300 text-base-content text-xs px-2 py-1 rounded whitespace-nowrap z-10"
            style={{
              left: handleX,
              top: handleY + handleRadius + 8,
              transform: 'translateX(-50%)',
            }}
          >
            Adjustable once others join
          </div>
        )}

        {/* Center content - pointer-events-none so it doesn't block drag on chart */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-xs text-base-content/50 mb-0.5">You</span>
          {isInteractive ? (
            <div className="flex items-baseline gap-0.5 pointer-events-auto">
              <span className="text-base-content/50 text-sm">$</span>
              <input
                type="number"
                className={`w-16 text-center text-lg font-bold bg-transparent border-none outline-none focus:ring-0 ${!validation.isValid ? 'text-error' : 'text-base-content'}`}
                value={inputValue}
                onChange={handleInputChange}
                onBlur={handleInputBlur}
                onFocus={handleInputFocus}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                step="1"
                min={Math.round(minContribution)}
                max={Math.round(maxContribution)}
              />
            </div>
          ) : (
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold text-base-content">
                ${Math.round(displayAmount)}
              </span>
            </div>
          )}
        </div>

        {/* Percentage tooltip - visible only while dragging, positioned outside the chart */}
        {isDragging && (() => {
          // Position tooltip outward from handle (away from center)
          const tooltipOffset = 30;
          const tooltipRadius = outerRadius + tooltipOffset;
          const tooltipX = center + tooltipRadius * Math.sin(yourEndAngle);
          const tooltipY = center - tooltipRadius * Math.cos(yourEndAngle);

          return (
            <div
              className="absolute pointer-events-none bg-base-100 border border-base-300 rounded px-2 py-1 text-xs font-medium text-base-content"
              style={{
                left: tooltipX,
                top: tooltipY,
                transform: 'translate(-50%, -50%)',
              }}
            >
              {Math.round(yourPercent)}%
            </div>
          );
        })()}
      </div>

    </div>
  );
}
