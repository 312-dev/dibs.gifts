"use client";

import { DayPicker, DateRange } from 'react-day-picker';
import 'react-day-picker/style.css';
import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Calendar, X } from 'lucide-react';
import { format } from 'date-fns';

export interface DateRangePickerProps {
  /** Single date value when range mode is disabled */
  value?: Date | null;
  /** Date range value when range mode is enabled [startDate, endDate] */
  rangeValue?: [Date | null, Date | null];
  /** Callback when single date changes */
  onChange?: (date: Date | null) => void;
  /** Callback when date range changes */
  onRangeChange?: (range: [Date | null, Date | null]) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Range placeholder text */
  rangePlaceholder?: string;
  /** Whether the field is disabled */
  disabled?: boolean;
  /** Whether the field is clearable */
  clearable?: boolean;
  /** Additional className for the wrapper */
  className?: string;
  /** Label for the range checkbox */
  rangeLabel?: string;
  /** Whether range mode is enabled by default */
  defaultRangeMode?: boolean;
  /** Value format for display */
  valueFormat?: string;
  /** Whether to show the range mode toggle */
  enableRangeMode?: boolean;
}

export function DateRangePicker({
  value,
  rangeValue,
  onChange,
  onRangeChange,
  placeholder = "Pick a date",
  rangePlaceholder = "Pick date range",
  disabled = false,
  clearable = true,
  className,
  rangeLabel = "Select date range",
  defaultRangeMode = false,
  valueFormat = "MMM d, yyyy",
  enableRangeMode = true,
}: DateRangePickerProps) {
  const [isRangeMode, setIsRangeMode] = useState(defaultRangeMode && enableRangeMode);
  const [opened, setOpened] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setOpened(false);
      }
    }

    if (opened) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [opened]);

  const handleRangeModeChange = (checked: boolean) => {
    if (!enableRangeMode) return;
    setIsRangeMode(checked);
    // Clear values when switching modes
    if (checked) {
      onChange?.(null);
    } else {
      onRangeChange?.([null, null]);
    }
  };

  const handleDatePickerChange = (selected: Date | DateRange | undefined) => {
    if (isRangeMode) {
      // Handle range selection
      const range = selected as DateRange | undefined;
      onRangeChange?.([range?.from || null, range?.to || null]);
    } else {
      // Handle single date selection
      onChange?.(selected as Date || null);
      // Close dropdown after single date selection
      setOpened(false);
    }
  };

  const handleClear = () => {
    if (isRangeMode) {
      onRangeChange?.([null, null]);
    } else {
      onChange?.(null);
    }
  };

  const getDisplayValue = () => {
    try {
      if (isRangeMode) {
        const [start, end] = rangeValue || [null, null];
        if (start && end) {
          // Use shortened format for range mode to fit both dates
          const shortFormat = 'MMM d';
          return `${format(start, shortFormat)} - ${format(end, shortFormat)}`;
        } else if (start) {
          // Show single date when only start is selected in range mode
          return format(start, valueFormat);
        } else if (end) {
          // Show single date when only end is selected (edge case)
          return format(end, valueFormat);
        }
        return '';
      } else {
        return value ? format(value, valueFormat) : '';
      }
    } catch (error) {
      console.error('Date formatting error:', error);
      return '';
    }
  };

  const hasValue = isRangeMode ? (rangeValue?.[0] || rangeValue?.[1]) : value;

  // Get the current selection for react-day-picker
  const getPickerValue = () => {
    if (isRangeMode) {
      const [start, end] = rangeValue || [null, null];
      if (start || end) {
        return { from: start || undefined, to: end || undefined };
      }
      return undefined;
    } else {
      return value || undefined;
    }
  };

  // Get the default month to display (current selection or today)
  const getDefaultMonth = () => {
    if (isRangeMode) {
      const [start] = rangeValue || [null, null];
      return start || value || new Date();
    } else {
      return value || new Date();
    }
  };

  return (
    <div className={cn("relative w-full", className)}>
      {/* Input trigger */}
      <div ref={triggerRef} className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
          <Calendar className="h-4 w-4 text-base-content/60" />
        </div>
        <input
          type="text"
          readOnly
          placeholder={isRangeMode ? rangePlaceholder : placeholder}
          value={getDisplayValue()}
          onClick={() => !disabled && setOpened(!opened)}
          disabled={disabled}
          className={cn(
            "input input-bordered w-full h-10 cursor-pointer pl-10 pr-10",
            disabled && "input-disabled cursor-not-allowed"
          )}
        />
        {clearable && hasValue && !disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClear();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 text-base-content/60 hover:text-base-content transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {opened && (
        <div
          ref={dropdownRef}
          className="absolute top-full left-0 mt-2 z-1000 bg-base-100 border border-base-300 rounded-lg shadow-lg"
        >
          {enableRangeMode && (
            <div className="p-4 border-b border-base-200">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRangeMode}
                  onChange={(e) => handleRangeModeChange(e.target.checked)}
                  className="checkbox checkbox-sm"
                />
                <span className="text-sm">{rangeLabel}</span>
              </label>
            </div>
          )}
          <div className="p-3">
            {/* @ts-expect-error - DayPicker type inference is complex with dynamic mode */}
            <DayPicker
              mode={isRangeMode ? 'range' : 'single'}
              selected={getPickerValue()}
              onSelect={handleDatePickerChange}
              defaultMonth={getDefaultMonth()}
              showOutsideDays={true}
              classNames={{
                root: 'rdp-custom',
                months: 'flex flex-col sm:flex-row gap-4',
                month: 'space-y-3 w-fit',
                month_caption: 'flex justify-center pt-1 relative items-center mb-3 px-10',
                caption_label: 'text-sm font-medium',
                nav: 'space-x-1 flex items-center',
                button_previous: 'absolute left-0 h-7 w-7 bg-transparent p-0 text-base-content/60 hover:text-base-content inline-flex items-center justify-center rounded-md hover:bg-base-200 transition-colors',
                button_next: 'absolute right-0 h-7 w-7 bg-transparent p-0 text-base-content/60 hover:text-base-content inline-flex items-center justify-center rounded-md hover:bg-base-200 transition-colors',
                month_grid: 'w-full border-collapse space-y-1',
                weekdays: 'flex justify-between',
                weekday: 'text-base-content/60 rounded-md w-8 font-normal text-[0.8rem] text-center',
                week: 'flex w-full justify-between mt-1',
                day: 'h-8 w-8 text-center text-sm p-0 relative hover:bg-base-200 rounded-md inline-flex items-center justify-center font-normal cursor-pointer',
                day_button: 'h-8 w-8 p-0 font-normal',
                selected: 'bg-primary text-primary-content hover:bg-primary hover:text-primary-content focus:bg-primary focus:text-primary-content',
                today: 'bg-base-200',
                outside: 'opacity-50',
                disabled: 'opacity-30 cursor-not-allowed',
                range_middle: 'bg-base-200',
                hidden: 'invisible',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
