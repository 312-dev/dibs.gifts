# DateRangePicker Component

A flexible date picker component with a checkbox inside the popover to toggle between single date and date range selection modes.

## Features

- ✅ Single date selection (default)
- ✅ Date range selection (via checkbox toggle)
- ✅ **Checkbox inside the date picker popover** (not outside)
- ✅ Checkbox unchecked by default
- ✅ Built with react-day-picker plus Tailwind + daisyUI primitives
- ✅ Celebration palette styling
- ✅ Clearable dates with X icon
- ✅ Disabled state support
- ✅ Custom placeholders and labels
- ✅ TypeScript support
- ✅ Calendar icon indicator

## Installation

The component is already exported from `@/shared/ui`:

```tsx
import { DateRangePicker } from '@/shared/ui';
```

## Basic Usage

### Simple Date Picker with Range Option

```tsx
import { DateRangePicker } from '@/shared/ui';
import { useState } from 'react';

function MyComponent() {
  const [singleDate, setSingleDate] = useState<Date | null>(null);
  const [dateRange, setDateRange] = useState<[Date | null, Date | null]>([null, null]);

  return (
    <DateRangePicker
      value={singleDate}
      rangeValue={dateRange}
      onChange={setSingleDate}
      onRangeChange={setDateRange}
    />
  );
}
```

### With Custom Labels

```tsx
<DateRangePicker
  value={singleDate}
  rangeValue={dateRange}
  onChange={setSingleDate}
  onRangeChange={setDateRange}
  placeholder="Select start date"
  rangePlaceholder="Select start and end dates"
  rangeLabel="Multi-day event"
/>
```

### Default Range Mode

```tsx
<DateRangePicker
  value={singleDate}
  rangeValue={dateRange}
  onChange={setSingleDate}
  onRangeChange={setDateRange}
  defaultRangeMode={true}
  rangeLabel="Select date range"
/>
```

### Non-Clearable

```tsx
<DateRangePicker
  value={singleDate}
  rangeValue={dateRange}
  onChange={setSingleDate}
  onRangeChange={setDateRange}
  clearable={false}
/>
```

### Custom Date Format

```tsx
<DateRangePicker
  value={singleDate}
  rangeValue={dateRange}
  onChange={setSingleDate}
  onRangeChange={setDateRange}
  valueFormat="MMM dd, yyyy"
/>
```

## Props

| Prop               | Type                                            | Default               | Description                                   |
| ------------------ | ----------------------------------------------- | --------------------- | --------------------------------------------- |
| `value`            | `Date \| null`                                  | `undefined`           | Single date value when range mode is disabled |
| `rangeValue`       | `[Date \| null, Date \| null]`                  | `undefined`           | Date range value when range mode is enabled   |
| `onChange`         | `(date: Date \| null) => void`                  | `undefined`           | Callback when single date changes             |
| `onRangeChange`    | `(range: [Date \| null, Date \| null]) => void` | `undefined`           | Callback when date range changes              |
| `placeholder`      | `string`                                        | `"Pick a date"`       | Placeholder for single date mode              |
| `rangePlaceholder` | `string`                                        | `"Pick date range"`   | Placeholder for range mode                    |
| `disabled`         | `boolean`                                       | `false`               | Whether the field is disabled                 |
| `clearable`        | `boolean`                                       | `true`                | Whether the field is clearable                |
| `className`        | `string`                                        | `undefined`           | Additional className for the wrapper          |
| `rangeLabel`       | `string`                                        | `"Select date range"` | Label for the range checkbox                  |
| `defaultRangeMode` | `boolean`                                       | `false`               | Whether range mode is enabled by default      |
| `valueFormat`      | `string`                                        | `"MMMM D, YYYY"`      | Value format for display                      |

## Demo

A demo page is available at `/demo/date-range-picker` to test the component with various configurations.

## Implementation Details

- Built with `react-day-picker` and a custom Tailwind/daisyUI popover
- Uses custom Checkbox component from `@/shared/ui`
- Checkbox appears inside the popover, above the calendar
- Automatically clears values when switching between modes
- Follows celebration palette design system
- Consistent styling with h-10 height and border-input border
- Calendar icon on the left, clear (X) icon on the right when value exists
- Single input field that handles both single and range dates
