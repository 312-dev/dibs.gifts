'use client';

import { useState, useRef } from 'react';
import { Check, Copy } from 'lucide-react';
import { Tooltip } from '@/shared/ui';

export type ShippingAddress = {
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  specialInstructions?: string;
};

interface ShippingAddressTooltipProps {
  address: ShippingAddress | null | undefined;
  children: React.ReactNode;
}

/**
 * ShippingAddressTooltip - Interactive tooltip that displays shipping address
 * with click-to-copy functionality for each line or the full address.
 */
export function ShippingAddressTooltip({ address, children }: ShippingAddressTooltipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  if (!address?.street) {
    return (
      <Tooltip label="Ship directly to owner">
        {children as React.ReactElement}
      </Tooltip>
    );
  }

  const addressLines = [
    { label: 'street', value: address.street },
    { label: 'city', value: [address.city, address.state, address.zipCode].filter(Boolean).join(', ') },
    { label: 'country', value: address.country },
  ].filter((line) => line.value);

  const fullAddress = addressLines.map((l) => l.value).join('\n');

  const copyToClipboard = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 1500);
  };

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => setIsOpen(false), 150);
  };

  return (
    <div className="relative inline-block" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      {children}
      {isOpen && (
        <div
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 p-3 shadow-lg bg-base-100 border border-base-300 rounded-lg min-w-[220px]"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <div className="space-y-1">
            {addressLines.map((line, i) => (
              <div
                key={i}
                className={`cursor-pointer hover:bg-base-200 -mx-2 px-2 py-1 rounded transition-colors ${copied === line.label ? 'bg-success/10' : ''}`}
                onClick={() => copyToClipboard(line.value!, line.label)}
              >
                <span
                  className={`text-sm select-all ${copied === line.label ? 'text-success' : 'text-base-content'}`}
                >
                  {copied === line.label ? '✓ Copied!' : line.value}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-base-300 mt-2 pt-2">
            <button className="btn btn-xs btn-ghost w-full gap-1.5" onClick={() => copyToClipboard(fullAddress, 'full')}>
              {copied === 'full' ? (
                <>
                  <Check className="h-3 w-3 text-success" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy full address
                </>
              )}
            </button>
          </div>
          <p className={`text-[10px] text-center mt-2 ${copied ? 'text-success' : 'text-base-content/40'}`}>
            {copied ? '(copied!)' : '(click text to copy)'}
          </p>
          {/* Arrow */}
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-1.5 w-3 h-3 bg-base-100 border-r border-b border-base-300 rotate-45" />
        </div>
      )}
    </div>
  );
}
