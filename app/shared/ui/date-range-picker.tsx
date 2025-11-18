"use client";

import { DayPicker, DateRange } from 'react-day-picker';
import 'react-day-picker/style.css';
import { Popover, ActionIcon, Input } from '@/shared/ui';
import { Checkbox } from '@/shared/ui/checkbox';
import { useState } from 'react';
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
}: DateRangePickerProps) {
  const [isRangeMode, setIsRangeMode] = useState(defaultRangeMode);
  const [opened, setOpened] = useState(false);

  const handleRangeModeChange = (checked: boolean) => {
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

  return (
    <Popover
      opened={opened}
      onChange={setOpened}
      position="bottom-start"
      shadow="md"
      withinPortal
      zIndex={300}
    >
      <Popover.Target>
        <div className={cn("relative w-full", className)}>
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </div>
            <Input
              readOnly
              placeholder={isRangeMode ? rangePlaceholder : placeholder}
              value={getDisplayValue()}
              onClick={() => !disabled && setOpened(true)}
              disabled={disabled}
              className="h-10 cursor-pointer pl-10 pr-10"
            />
            {clearable && hasValue && !disabled && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 z-10">
                <ActionIcon
                  unstyled
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClear();
                  }}
                  className="text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                >
                  <X className="h-4 w-4" />
                </ActionIcon>
              </div>
            )}
          </div>
        </div>
      </Popover.Target>
      <Popover.Dropdown className="bg-background border-input p-0 shadow-lg rounded-lg">
        <div className="space-y-3 p-4 border-b border-border">
          <label className="flex items-center gap-2 cursor-pointer">
            <Checkbox
              checked={isRangeMode}
              onCheckedChange={handleRangeModeChange}
            />
            <span className="text-sm">{rangeLabel}</span>
          </label>
        </div>
        <div className="p-4">
          <DayPicker
            mode={isRangeMode ? 'range' : 'single'}
            selected={getPickerValue()}
            onSelect={handleDatePickerChange}
            className="rdp-custom"
            classNames={{
              root: 'text-foreground',
              months: 'flex flex-col sm:flex-row gap-4',
              month: 'space-y-4',
              caption: 'flex justify-center pt-1 relative items-center',
              caption_label: 'text-sm font-medium',
              nav: 'space-x-1 flex items-center',
              nav_button: 'h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 inline-flex items-center justify-center rounded-md hover:bg-muted',
              nav_button_previous: 'absolute left-1',
              nav_button_next: 'absolute right-1',
              table: 'w-full border-collapse space-y-1',
              head_row: 'flex',
              head_cell: 'text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]',
              row: 'flex w-full mt-2',
              cell: 'text-center text-sm p-0 relative [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20',
              day: 'h-9 w-9 p-0 font-normal aria-selected:opacity-100 hover:bg-muted rounded-md inline-flex items-center justify-center',
              day_selected: 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground',
              day_today: 'bg-accent text-accent-foreground',
              day_outside: 'text-muted-foreground opacity-50',
              day_disabled: 'text-muted-foreground opacity-50',
              day_range_middle: 'aria-selected:bg-accent aria-selected:text-accent-foreground',
              day_hidden: 'invisible',
            }}
          />
        </div>
      </Popover.Dropdown>
    </Popover>
  );
}
