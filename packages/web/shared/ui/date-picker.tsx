"use client";

import * as React from "react";
import { DateRangePicker, DateRangePickerProps } from "./date-range-picker";

export interface DatePickerProps extends Omit<DateRangePickerProps, "rangeValue" | "onRangeChange" | "rangePlaceholder" | "rangeLabel" | "defaultRangeMode" | "enableRangeMode"> {
  /** The selected date */
  value?: Date | null;
  /** Callback when date changes */
  onChange?: (date: Date | null) => void;
}

/**
 * DatePicker component
 * A wrapper around DateRangePicker that enforces single date selection mode.
 */
export function DatePicker(props: DatePickerProps) {
  return (
    <DateRangePicker
      {...props}
      enableRangeMode={false}
      defaultRangeMode={false}
    />
  );
}
