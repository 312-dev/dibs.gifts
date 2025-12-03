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
    <Popover opened={emojiOpen} onChange={setEmojiOpen} position="bottom-start" width="target" className="w-full">
        <Popover.Target>
          <div className="input input-bordered flex w-full items-stretch p-0 focus-within:outline-none focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 focus-within:ring-offset-base-100">
            <button
              type="button"
              className="flex min-h-full min-w-12 items-center justify-center border-r border-base-content/10 bg-base-200/30 px-2 transition-colors hover:bg-base-200/50 active:bg-base-200/70 rounded-l-(--radius-field)"
              onClick={() => setEmojiOpen((o) => !o)}
              title="Choose event icon"
            >
              <span className="text-lg">{eventIcon || '🎁'}</span>
            </button>

            <input
              id={id}
              type="text"
              value={eventName}
              onChange={(e) => onEventNameChange(e.target.value)}
              placeholder={placeholder}
              className="flex-1 min-w-0 border-0 bg-transparent px-3 py-2 font-sans text-base text-base-content placeholder:text-base-content/60 focus:outline-none"
            />
          </div>
        </Popover.Target>

        <Popover.Dropdown className="p-0">
          <EmojiPickerLib
            onEmojiClick={handleEmojiClick}
            theme={Theme.AUTO}
            searchDisabled={false}
            skinTonesDisabled
            height={350}
            width={320}
          />
        </Popover.Dropdown>
    </Popover>
  );
}
