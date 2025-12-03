"use client";

import { useState } from "react";
import { Popover, Text, Input } from "@/shared/ui";
import { useTheme } from "@/lib/utils/theme";
import EmojiPickerLib, { EmojiClickData, Theme } from "emoji-picker-react";
import { X } from "lucide-react";

interface EmojiPickerProps {
  value?: string;
  onChange: (emoji: string) => void;
  placeholder?: string;
  textValue?: string;
  onTextChange?: (text: string) => void;
  textPlaceholder?: string;
}

export function EmojiPicker({
  value,
  onChange,
  placeholder = "Select emoji",
  textValue,
  onTextChange,
  textPlaceholder = "Enter name",
}: EmojiPickerProps) {
  const [opened, setOpened] = useState(false);
  const { resolvedTheme } = useTheme();

  const handleEmojiClick = (emojiData: EmojiClickData) => {
    onChange(emojiData.emoji);
    setOpened(false);
  };

  // Determine theme based on resolved theme (accounts for system preference)
  const emojiTheme = resolvedTheme === 'dark' ? Theme.DARK : Theme.LIGHT;

  // If used with text input (split input mode)
  if (onTextChange !== undefined) {
    return (
      <div className="relative flex items-center gap-0 h-10 w-full">
        {/* Emoji selector button as a prefix */}
        <Popover opened={opened} onChange={setOpened} position="bottom-start" width="auto">
          <Popover.Target>
            <button
              type="button"
              onClick={() => setOpened((o) => !o)}
              className="flex items-center justify-center rounded-l-lg rounded-r-none border border-r-0 border-base-300 bg-base-100 px-3 hover:bg-accent/50 transition-colors focus-within:outline-none focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 min-w-[60px] h-full self-stretch"
            >
              {value ? (
                <span className="text-2xl leading-none">{value}</span>
              ) : (
                <Text size="sm" className="text-base-content/60 font-normal">
                  {placeholder}
                </Text>
              )}
            </button>
          </Popover.Target>

          <Popover.Dropdown className="p-0">
            <EmojiPickerLib
              onEmojiClick={handleEmojiClick}
              theme={emojiTheme}
              searchDisabled={false}
              height={350}
              width={320}
              previewConfig={{ showPreview: false }}
              skinTonesDisabled
              style={{
                "--epr-category-navigation-button-size": "24px",
                "--epr-header-padding": "8px 8px 4px 8px",
                "--epr-search-input-height": "32px",
                "--epr-category-label-height": "24px",
                "--epr-preview-height": "0px",
              } as React.CSSProperties}
            />
            {value && (
              <div className="border-t border-base-300 px-4 py-3 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setOpened(false);
                  }}
                  title="Clear emoji"
                  className="inline-flex items-center justify-center rounded-lg p-2 hover:bg-base-200 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </Popover.Dropdown>
        </Popover>

        {/* Text input */}
        <div className="flex-1 min-w-0 h-full">
          <Input
            value={textValue}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder={textPlaceholder}
            className="h-full rounded-l-none rounded-r-lg border-l-0"
          />
        </div>
      </div>
    );
  }

  // Original standalone mode (for backward compatibility)
  return (
    <Popover opened={opened} onChange={setOpened} position="bottom-start" width="auto">
      <Popover.Target>
        <button
          type="button"
          onClick={() => setOpened((o) => !o)}
          className="flex h-10 w-full items-center justify-start rounded-lg border border-base-300 bg-base-100 px-3 hover:bg-accent/50 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          {value ? (
            <span className="flex items-center gap-2">
              <span className="text-xl">{value}</span>
              <Text size="sm" className="text-base-content/60">
                Change
              </Text>
            </span>
          ) : (
            <Text size="sm" className="text-base-content/60 font-normal">
              {placeholder}
            </Text>
          )}
        </button>
      </Popover.Target>

      <Popover.Dropdown className="p-0">
        <EmojiPickerLib
          onEmojiClick={handleEmojiClick}
          theme={emojiTheme}
          searchDisabled={false}
          height={350}
          width={320}
          previewConfig={{ showPreview: false }}
          skinTonesDisabled
          style={{
            "--epr-category-navigation-button-size": "24px",
            "--epr-header-padding": "8px 8px 4px 8px",
            "--epr-search-input-height": "32px",
            "--epr-category-label-height": "24px",
            "--epr-preview-height": "0px",
          } as React.CSSProperties}
        />
        {value && (
          <div className="border-t border-base-300 px-4 py-3 flex justify-center">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpened(false);
              }}
              title="Clear emoji"
              className="inline-flex items-center justify-center rounded-md p-2 hover:bg-base-200 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </Popover.Dropdown>
    </Popover>
  );
}
