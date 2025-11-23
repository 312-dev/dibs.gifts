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
}) => {
  const colorInputRef = React.useRef<HTMLInputElement>(null);

  // Check if hex value is valid
  const hexPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
  const isValidHex = hexValue ? hexPattern.test(hexValue) : false;

  // Handle color picker change
  const handleColorPickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onHexChange?.(e.target.value);
  };

  // Handle text input change
  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  return (
    <div className={cn('flex items-center gap-2', className)}>
      {/* Color preview dot / color picker trigger */}
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => colorInputRef.current?.click()}
          className={cn(
            'w-8 h-8 rounded-full border-2 border-base-300 cursor-pointer transition-all hover:scale-105 hover:border-primary/50',
            !isValidHex && 'bg-base-200'
          )}
          style={isValidHex ? { backgroundColor: hexValue } : undefined}
          title="Pick a color"
        />
        <input
          ref={colorInputRef}
          type="color"
          value={isValidHex ? hexValue : '#000000'}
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
        placeholder={placeholder}
        className="input input-bordered flex-1"
      />

    </div>
  );
};

ColorPicker.displayName = 'ColorPicker';
