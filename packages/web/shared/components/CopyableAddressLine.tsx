'use client';

import { useState } from 'react';
import { Tooltip } from '@/shared/ui';

interface CopyableAddressLineProps {
  text: string;
  className?: string;
}

export function CopyableAddressLine({ text, className }: CopyableAddressLineProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // Split by newlines to render each line on its own
  const lines = text.split('\n');

  return (
    <Tooltip label={copied ? 'Copied!' : 'Click to copy'} className="block">
      <div
        className={`cursor-pointer hover:text-primary transition-colors ${copied ? 'text-success' : ''} ${className || ''}`}
        onClick={handleCopy}
      >
        {copied ? '✓ Copied!' : lines.map((line, i) => (
          <span key={i}>
            {line}
            {i < lines.length - 1 && <br />}
          </span>
        ))}
      </div>
    </Tooltip>
  );
}
