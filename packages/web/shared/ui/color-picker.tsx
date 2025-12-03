'use client';

import * as React from 'react';
import { cn } from '@/lib/utils/cn';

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
 * The text input shows the display name, the color dot shows/sets the hex color
 * Users must explicitly pick a color using the color picker - no automatic conversion from text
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

  // Check if hex value is valid
  const hexPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
  const isValidHex = hexValue ? hexPattern.test(hexValue) : false;
  const hasDisplayHex = isValidHex;

  // Handle color picker change
  const handleColorPickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onHexChange?.(e.target.value);
  };

  // Handle text input change - just update the text, no auto hex conversion
  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  // Clear hex if text is empty on blur
  const handleTextBlur = () => {
    if (onHexChange && !value.trim()) {
      onHexChange('');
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
          style={hasDisplayHex ? { backgroundColor: hexValue } : undefined}
        />
        <input
          ref={colorInputRef}
          type="color"
          value={hasDisplayHex ? hexValue : '#000000'}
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
