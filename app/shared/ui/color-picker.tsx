'use client';

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

// CSS named colors mapped to hex values
const CSS_COLOR_NAMES: Record<string, string> = {
  // Basic colors
  black: '#000000',
  white: '#ffffff',
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  yellow: '#ffff00',
  orange: '#ffa500',
  purple: '#800080',
  pink: '#ffc0cb',
  brown: '#a52a2a',
  gray: '#808080',
  grey: '#808080',
  // Extended colors
  aqua: '#00ffff',
  beige: '#f5f5dc',
  coral: '#ff7f50',
  crimson: '#dc143c',
  cyan: '#00ffff',
  gold: '#ffd700',
  indigo: '#4b0082',
  ivory: '#fffff0',
  khaki: '#f0e68c',
  lavender: '#e6e6fa',
  lime: '#00ff00',
  magenta: '#ff00ff',
  maroon: '#800000',
  mint: '#98fb98',
  navy: '#000080',
  olive: '#808000',
  peach: '#ffcba4',
  plum: '#dda0dd',
  salmon: '#fa8072',
  silver: '#c0c0c0',
  tan: '#d2b48c',
  teal: '#008080',
  turquoise: '#40e0d0',
  violet: '#ee82ee',
  // Common variations
  lightblue: '#add8e6',
  lightgreen: '#90ee90',
  lightgray: '#d3d3d3',
  lightgrey: '#d3d3d3',
  lightpink: '#ffb6c1',
  darkblue: '#00008b',
  darkgreen: '#006400',
  darkgray: '#a9a9a9',
  darkgrey: '#a9a9a9',
  darkred: '#8b0000',
  skyblue: '#87ceeb',
  royalblue: '#4169e1',
  forestgreen: '#228b22',
  hotpink: '#ff69b4',
  deeppink: '#ff1493',
};

/**
 * Try to infer a hex color from a text input
 * Handles CSS color names (case-insensitive, with/without spaces)
 */
function inferHexFromText(text: string): string | null {
  if (!text) return null;

  // Normalize: lowercase and remove spaces
  const normalized = text.toLowerCase().replace(/\s+/g, '');

  // Check if it's already a valid hex
  if (/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(text)) {
    return text;
  }

  // Look up in CSS color names
  return CSS_COLOR_NAMES[normalized] || null;
}

export interface ColorPickerProps {
  /** Display text for the color (e.g., "Navy Blue", "Red") */
  value: string;
  onChange: (value: string) => void;
  /** Hex color value for the color dot */
  hexValue?: string;
  onHexChange?: (hex: string) => void;
  id?: string;
  placeholder?: string;
  className?: string;
  size?: 'sm' | 'md';
}

/**
 * ColorPicker - A color input with separate display text and hex value
 * The text input shows the display name, the dot shows the hex color
 */
export const ColorPicker: React.FC<ColorPickerProps> = ({
  value,
  onChange,
  hexValue,
  onHexChange,
  id,
  placeholder = 'e.g., Blue, Red, Navy',
  className,
  size = 'md',
}) => {
  const colorInputRef = React.useRef<HTMLInputElement>(null);
  const prevValueRef = React.useRef(value);

  // Check if hex value is valid
  const hexPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
  const isValidHex = hexValue ? hexPattern.test(hexValue) : false;

  // Infer hex from text
  const inferredHex = React.useMemo(() => inferHexFromText(value), [value]);

  // Determine display hex:
  // - If text matches a known color, use that (text takes priority when it matches)
  // - Otherwise use the explicit hex value from the color picker
  const displayHex = inferredHex || (isValidHex ? hexValue : null);
  const hasDisplayHex = displayHex && hexPattern.test(displayHex);

  // Handle color picker change
  const handleColorPickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onHexChange?.(e.target.value);
  };

  // Handle text input change - update hex if it matches a known color
  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);

    // If the new text matches a known color, update the hex
    if (onHexChange) {
      const inferred = inferHexFromText(newValue);
      if (inferred) {
        onHexChange(inferred);
      }
    }
  };

  // Update hex on blur if text matches a known color
  const handleTextBlur = () => {
    if (onHexChange) {
      const inferred = inferHexFromText(value);
      if (inferred && inferred !== hexValue) {
        onHexChange(inferred);
      } else if (!inferred && !value.trim()) {
        // Clear hex if text is empty
        onHexChange('');
      }
    }
  };

  const inputSizeClass = size === 'sm' ? 'input-sm' : '';

  return (
    <label className={cn('input input-bordered flex items-center gap-0 pl-1 w-full', inputSizeClass, className)}>
      {/* Color swatch - clickable to open color picker */}
      <div
        className="relative shrink-0 cursor-pointer"
        onClick={() => colorInputRef.current?.click()}
        title="Pick a color"
      >
        <div
          className={cn(
            'w-5 h-5 rounded border border-base-content/20',
            !hasDisplayHex && 'bg-base-300'
          )}
          style={hasDisplayHex ? { backgroundColor: displayHex } : undefined}
        />
        <input
          ref={colorInputRef}
          type="color"
          value={hasDisplayHex ? displayHex : '#000000'}
          onChange={handleColorPickerChange}
          className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
          tabIndex={-1}
        />
      </div>

      {/* Text input for color display name */}
      <input
        id={id}
        type="text"
        value={value}
        onChange={handleTextChange}
        onBlur={handleTextBlur}
        placeholder={placeholder}
        className={cn('grow bg-transparent outline-none ml-2', size === 'sm' ? 'text-sm' : 'text-base')}
      />
    </label>
  );
};

ColorPicker.displayName = 'ColorPicker';
