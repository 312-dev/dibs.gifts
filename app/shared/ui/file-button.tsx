'use client';

/**
 * FileButton component
 * Button that triggers file input dialog
 */

import * as React from 'react';
import { Button, ButtonProps } from './button';

export interface FileButtonProps extends Omit<ButtonProps, 'onChange'> {
  onChange: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
}

export const FileButton = React.forwardRef<HTMLButtonElement, FileButtonProps>(
  ({ onChange, accept, multiple, children, ...props }, ref) => {
    const inputRef = React.useRef<HTMLInputElement>(null);

    const handleClick = () => {
      inputRef.current?.click();
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      onChange(files);
    };

    return (
      <>
        <Button ref={ref} onClick={handleClick} {...props}>
          {children}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleChange}
          className="hidden"
        />
      </>
    );
  }
);
FileButton.displayName = 'FileButton';
