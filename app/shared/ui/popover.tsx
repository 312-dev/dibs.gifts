/**
 * Popover component wrapper
 * Re-exports Mantine Popover with all sub-components for type safety
 */

import {
  Popover as MantinePopover,
  type PopoverProps,
  type PopoverTargetProps,
  type PopoverDropdownProps,
} from '@mantine/core';

export const Popover = Object.assign(MantinePopover, {
  Target: MantinePopover.Target,
  Dropdown: MantinePopover.Dropdown,
});

export type { PopoverProps, PopoverTargetProps, PopoverDropdownProps };
