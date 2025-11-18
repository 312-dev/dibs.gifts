"use client";

import { useState } from "react";
import { Popover, Button, Text, Stack } from "@/shared/ui";
import { cn } from "@/lib/utils/cn";

const DEFAULT_EMOJIS = [
  // Celebrations & Events
  "🎉", "🎊", "🎈", "🎁", "🎂", "🎃", "🎄", "🎆", "🎇", "✨",
  // Hearts & Love
  "❤️", "💕", "💖", "💗", "💝", "💞", "💓", "💘", "💟", "💌",
  // Seasonal & Weather
  "☀️", "🌙", "⭐", "🌟", "🌈", "🌸", "🌺", "🌻", "🌼", "🌷",
  // Food & Drink
  "🍰", "🧁", "🍪", "🍕", "🍔", "🍟", "🌮", "🍿", "🍩", "🎂",
  // Activities & Sports
  "⚽", "🏀", "🎾", "🏈", "⚾", "🎱", "🎯", "🎮", "🎲", "🎳",
  // Music & Art
  "🎵", "🎶", "🎸", "🎹", "🎺", "🎻", "🎭", "🎨", "🎬", "📸",
  // Travel & Places
  "✈️", "🚗", "🚢", "🏖️", "🏝️", "🏔️", "🏕️", "🎡", "🎢", "🎠",
  // Objects
  "📚", "💻", "📱", "⌚", "🎓", "👑", "💎", "🔔", "🕯️", "🎀",
  // Symbols
  "🔥", "💫", "⚡", "💥", "💯", "🌟", "🎯", "🏆", "🥇", "🎖️",
];

interface EmojiPickerProps {
  value?: string;
  onChange: (emoji: string) => void;
  placeholder?: string;
}

export function EmojiPicker({ value, onChange, placeholder = "Select emoji" }: EmojiPickerProps) {
  const [opened, setOpened] = useState(false);

  return (
    <Popover opened={opened} onChange={setOpened} position="bottom-start" width={320}>
      <Popover.Target>
        <Button
          variant="outline"
          onClick={() => setOpened((o) => !o)}
          className="h-10 min-w-[120px] justify-start font-normal"
        >
          {value ? (
            <span className="flex items-center gap-2">
              <span className="text-xl">{value}</span>
              <Text size="sm" className="text-muted-foreground">
                Change
              </Text>
            </span>
          ) : (
            <Text size="sm" className="text-muted-foreground">
              {placeholder}
            </Text>
          )}
        </Button>
      </Popover.Target>

      <Popover.Dropdown className="p-4">
        <Stack gap="sm">
          <Text size="sm" fw={600} className="text-foreground">
            Choose an emoji
          </Text>

          <div className="grid grid-cols-10 gap-1">
            {DEFAULT_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => {
                  onChange(emoji);
                  setOpened(false);
                }}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-md text-xl transition-all",
                  "hover:bg-muted hover:scale-110",
                  "active:scale-95",
                  value === emoji && "bg-primary/15 ring-2 ring-primary"
                )}
                type="button"
              >
                {emoji}
              </button>
            ))}
          </div>

          {value && (
            <Button
              variant="subtle"
              size="sm"
              onClick={() => {
                onChange("");
                setOpened(false);
              }}
              className="mt-2"
            >
              Clear selection
            </Button>
          )}
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}
