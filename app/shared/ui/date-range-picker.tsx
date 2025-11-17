"use client";

import { DatePickerInput } from '@mantine/dates';
import { Checkbox } from '@/shared/ui/checkbox';
import { useState } from 'react';
import { cn } from '@/lib/utils';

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
  valueFormat = "MMMM D, YYYY",
}: DateRangePickerProps) {
  const [isRangeMode, setIsRangeMode] = useState(defaultRangeMode);

  const handleRangeModeChange = (checked: boolean) => {
    setIsRangeMode(checked);
    // Clear values when switching modes
    if (checked) {
      onChange?.(null);
    } else {
      onRangeChange?.([null, null]);
    }
  };

  return (
    <div className={cn("space-y-3", className)}>
      <Checkbox
        checked={isRangeMode}
        onCheckedChange={handleRangeModeChange}
        label={rangeLabel}
        disabled={disabled}
      />

      {isRangeMode ? (
        <DatePickerInput
          type="range"
          value={rangeValue}
          onChange={onRangeChange}
          placeholder={rangePlaceholder}
          valueFormat={valueFormat}
          clearable={clearable}
          disabled={disabled}
          classNames={{
            input: 'h-10 border-input bg-background',
          }}
        />
      ) : (
        <DatePickerInput
          type="default"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          valueFormat={valueFormat}
          clearable={clearable}
          disabled={disabled}
          classNames={{
            input: 'h-10 border-input bg-background',
          }}
        />
      )}
    </div>
  );
}
