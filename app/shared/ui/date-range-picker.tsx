"use client";

import { DatePicker } from '@mantine/dates';
import { Popover, ActionIcon } from '@/shared/ui';
import { TextInput } from '@mantine/core';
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

  const handleDatePickerChange = (val: any) => {
    if (isRangeMode) {
      onRangeChange?.(val as [Date | null, Date | null]);
    } else {
      onChange?.(val as Date | null);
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
        <div className={cn("relative", className)}>
          <TextInput
            readOnly
            placeholder={isRangeMode ? rangePlaceholder : placeholder}
            value={getDisplayValue()}
            onClick={() => !disabled && setOpened(true)}
            disabled={disabled}
            classNames={{
              input: 'h-10 cursor-pointer border-input bg-background rounded-md border text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pl-10 pr-10',
            }}
            leftSection={<Calendar className="h-4 w-4 text-muted-foreground" />}
            rightSection={
              clearable && hasValue && !disabled ? (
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
              ) : null
            }
          />
        </div>
      </Popover.Target>
      <Popover.Dropdown className="bg-background border-input p-0">
        <div className="space-y-3 p-4 border-b border-border">
          <label className="flex items-center gap-2 cursor-pointer">
            <Checkbox
              checked={isRangeMode}
              onCheckedChange={handleRangeModeChange}
            />
            <span className="text-sm">{rangeLabel}</span>
          </label>
        </div>
        <DatePicker
          type={isRangeMode ? 'range' : 'default'}
          value={isRangeMode ? rangeValue : value}
          onChange={handleDatePickerChange}
          classNames={{
            calendarHeader: 'bg-background',
            calendarHeaderControl: 'text-foreground hover:bg-muted',
            calendarHeaderLevel: 'text-foreground hover:bg-muted',
            monthsListCell: 'text-foreground hover:bg-muted',
            yearsListCell: 'text-foreground hover:bg-muted',
            day: 'text-foreground hover:bg-muted data-[selected]:bg-primary data-[selected]:text-primary-foreground',
          }}
        />
      </Popover.Dropdown>
    </Popover>
  );
}
