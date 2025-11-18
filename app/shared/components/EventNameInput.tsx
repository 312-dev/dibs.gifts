'use client';

import { Input, Popover, Button, Text } from '@/shared/ui';
import EmojiPickerLib, { EmojiClickData, Theme } from 'emoji-picker-react';
import { useState } from 'react';

interface EventNameInputProps {
  eventName: string;
  onEventNameChange: (name: string) => void;
  eventIcon: string;
  onEventIconChange: (icon: string) => void;
  placeholder?: string;
  id?: string;
}

export function EventNameInput({
  eventName,
  onEventNameChange,
  eventIcon,
  onEventIconChange,
  placeholder = 'e.g., Christmas 2025',
  id = 'eventName',
}: EventNameInputProps) {
  const [emojiOpen, setEmojiOpen] = useState(false);

  const handleEmojiClick = (emojiData: EmojiClickData) => {
    onEventIconChange(emojiData.emoji);
    setEmojiOpen(false);
  };

  return (
    <div className="relative">
      <Popover opened={emojiOpen} onChange={setEmojiOpen} position="bottom-start">
        <div className="flex items-stretch rounded-lg border border-input bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
          <Popover.Target>
            <button
              type="button"
              className="flex min-h-10 min-w-12 items-center justify-center border-r border-input/50 bg-muted/30 px-2 transition-colors hover:bg-muted/50 active:bg-muted/70"
              onClick={() => setEmojiOpen((o) => !o)}
              title="Choose event icon"
            >
              <span className="text-lg">{eventIcon || '🎁'}</span>
            </button>
          </Popover.Target>

          <input
            id={id}
            type="text"
            value={eventName}
            onChange={(e) => onEventNameChange(e.target.value)}
            placeholder={placeholder}
            className="flex-1 border-0 bg-transparent px-3 py-2 font-sans text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
          />

          {eventIcon && (
            <button
              type="button"
              onClick={() => onEventIconChange('')}
              className="flex min-h-10 min-w-10 items-center justify-center border-l border-input/50 text-muted-foreground transition-colors hover:bg-muted/30 hover:text-foreground"
              title="Clear icon"
            >
              ✕
            </button>
          )}
        </div>

        <Popover.Dropdown className="p-0">
          <EmojiPickerLib
            onEmojiClick={handleEmojiClick}
            theme={Theme.AUTO}
            searchDisabled={false}
            height={350}
            width={320}
          />
          <div className="border-t border-border px-4 py-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onEventIconChange('');
                setEmojiOpen(false);
              }}
              className="w-full"
            >
              Clear selection
            </Button>
          </div>
        </Popover.Dropdown>
      </Popover>
    </div>
  );
}
