# Mantine to daisyUI Migration Plan

## Executive Summary

This document outlines the complete migration from Mantine v8 + Tailwind CSS v4 to daisyUI for the Adams Family Wishlist application. The migration is broken into 7 phases, designed to be executed incrementally with minimal disruption. By the end, all Mantine dependencies will be removed with no legacy/fallback code remaining.

**Estimated Scope:**
- 52+ files requiring updates
- 38 UI component wrappers to rewrite
- 21 page components to test
- Complete removal of 6 Mantine packages

---

## Current State Analysis

### Dependencies to Remove
```json
{
  "@mantine/core": "^8.3.8",
  "@mantine/dates": "^8.3.8",
  "@mantine/form": "^8.3.8",
  "@mantine/hooks": "^8.3.8",
  "@mantine/modals": "^8.3.8",
  "@mantine/notifications": "^8.3.8"
}
```

### Dependencies to Add
```json
{
  "daisyui": "^5.x.x",
  "react-hot-toast": "^2.x.x",
  "react-day-picker": "^9.x.x"
}
```

### Architecture Overview
- **Framework:** Next.js 16 (App Router) + React 19
- **Current UI:** Mantine v8 wrappers in `app/shared/ui/`
- **Styling:** Tailwind v4 with custom oklch color system
- **Forms:** React Hook Form + Zod
- **API:** tRPC v11

### Color System to Preserve
The project uses a custom oklch color palette that must be maintained:

**Light Mode:**
- Primary: `oklch(0.58 0.19 15)` - Warm coral
- Secondary: `oklch(0.61 0.15 280)` - Rich purple
- Accent: `oklch(0.63 0.15 260)` - Vibrant blue

**Dark Mode:**
- Primary: `oklch(0.76 0.15 350)` - Hot pink
- Secondary: `oklch(0.68 0.14 250)` - Vibrant blue
- Accent: `oklch(0.75 0.12 190)` - Bright cyan

### Font System to Preserve
- **Body:** Nunito (400, 500, 600, 700) - Base size: 1.25rem (20px)
- **Headings:** Poppins (700, 800, 900)

---

## Migration Strategy

### Guiding Principles
1. **No Legacy Code:** Each phase completely removes the replaced Mantine code
2. **Incremental Migration:** Components migrate independently; both systems coexist briefly
3. **Testing at Each Phase:** BrowserMCP validation after each phase
4. **Preserve Custom Styling:** 3D button effects, animations, and hover states remain
5. **Maintain Functionality:** All features work identically after migration

### Risk Mitigation
- Commit after each completed phase
- Use feature flags for complex component transitions
- Maintain comprehensive test coverage with BrowserMCP
- Document breaking changes in commit messages

---

## Phase 1: Foundation & Setup

**Goal:** Install daisyUI, configure theme, set up providers

### Tasks

#### 1.1 Install Dependencies
```bash
cd app
npm install daisyui@latest
npm install react-hot-toast@latest
npm install react-day-picker@latest date-fns@latest
```

#### 1.2 Configure Tailwind for daisyUI
**File:** `app/tailwind.config.js`

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
    './shared/**/*.{ts,tsx}',
    './features/**/*.{ts,tsx}',
    './widgets/**/*.{ts,tsx}',
  ],
  plugins: [require('daisyui')],
  daisyui: {
    themes: [
      {
        light: {
          // Map our custom oklch colors to daisyUI theme
          'primary': 'oklch(0.58 0.19 15)',
          'primary-content': 'oklch(0.99 0 0)',
          'secondary': 'oklch(0.61 0.15 280)',
          'secondary-content': 'oklch(0.99 0 0)',
          'accent': 'oklch(0.63 0.15 260)',
          'accent-content': 'oklch(0.99 0 0)',
          'neutral': 'oklch(0.42 0.05 250)',
          'neutral-content': 'oklch(0.99 0 0)',
          'base-100': 'oklch(0.96 0.008 250)',
          'base-200': 'oklch(0.87 0.02 250)',
          'base-300': 'oklch(0.88 0.01 250)',
          'base-content': 'oklch(0.15 0.08 260)',
          'info': 'oklch(0.63 0.13 280)',
          'info-content': 'oklch(0.99 0 0)',
          'success': 'oklch(0.66 0.13 150)',
          'success-content': 'oklch(0.99 0 0)',
          'warning': 'oklch(0.68 0.14 60)',
          'warning-content': 'oklch(0.22 0.03 30)',
          'error': 'oklch(0.577 0.245 27.325)',
          'error-content': 'oklch(0.99 0 0)',
        },
        dark: {
          'primary': 'oklch(0.76 0.15 350)',
          'primary-content': 'oklch(0.2 0.03 260)',
          'secondary': 'oklch(0.68 0.14 250)',
          'secondary-content': 'oklch(0.2 0.03 260)',
          'accent': 'oklch(0.75 0.12 190)',
          'accent-content': 'oklch(0.2 0.03 260)',
          'neutral': 'oklch(0.72 0.01 70)',
          'neutral-content': 'oklch(0.2 0.03 260)',
          'base-100': 'oklch(0.2 0.03 260)',
          'base-200': 'oklch(0.28 0.03 260)',
          'base-300': 'oklch(0.35 0.02 260)',
          'base-content': 'oklch(0.97 0.01 70)',
          'info': 'oklch(0.68 0.14 250)',
          'info-content': 'oklch(0.93 0.01 70)',
          'success': 'oklch(0.73 0.12 150)',
          'success-content': 'oklch(0.2 0.03 260)',
          'warning': 'oklch(0.74 0.1 40)',
          'warning-content': 'oklch(0.2 0.03 260)',
          'error': 'oklch(0.704 0.191 22.216)',
          'error-content': 'oklch(0.93 0.01 70)',
        },
      },
    ],
    darkTheme: 'dark',
    base: true,
    styled: true,
    utils: true,
  },
};
```

#### 1.3 Update globals.css
**File:** `app/app/globals.css`

Remove Mantine imports and overrides, add daisyUI setup:

```css
@import 'tailwindcss';

/* Tailwind v4 theme configuration - fonts and other design tokens */
@theme {
  /* Font families - reference CSS variables set by Next.js font loader */
  --font-family-sans: var(--font-nunito), ui-sans-serif, system-ui, sans-serif;
  --font-family-heading: var(--font-poppins), ui-sans-serif, system-ui, sans-serif;

  /* Radius tokens */
  --radius-sm: calc(1rem - 4px);
  --radius-md: calc(1rem - 2px);
  --radius-lg: 1rem;
  --radius-xl: calc(1rem + 4px);
}

/* CSS custom properties for colors and design tokens */
:root {
  --font-sans: var(--font-nunito), ui-sans-serif, system-ui, sans-serif;
  --radius: 1rem;
}

* {
  border-color: hsl(var(--b3) / 1);
}

body {
  font-family: var(--font-nunito), ui-sans-serif, system-ui, sans-serif;
  font-size: 1.25rem; /* 20px - larger for accessibility */
  line-height: 1.6;
}

h1, h2, h3, h4, h5, h6, .font-heading {
  font-family: var(--font-poppins), ui-sans-serif, system-ui, sans-serif;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.3;
}

p {
  line-height: 1.6;
}

/* Subtle animations for soft playful feel */
@keyframes slide-up {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes card-lift {
  0% {
    transform: translateY(0);
  }
  100% {
    transform: translateY(-4px);
  }
}

/* Card hover effects */
.card-twist-hover:hover {
  animation: card-lift 0.2s ease-out forwards;
}

/* Button Effects */
@keyframes underline-draw {
  0% {
    width: 0;
    left: 0;
  }
  100% {
    width: 100%;
  }
}

/* Button 3D Cartoony Effects */
.btn-3d {
  position: relative;
  transition: all 0.15s ease-out;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.btn-3d-primary {
  box-shadow: 0 4px 0 0 oklch(from oklch(var(--p)) calc(l - 0.1) c h);
}

.btn-3d-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 0 0 oklch(from oklch(var(--p)) calc(l - 0.1) c h);
}

.btn-3d-primary:active {
  transform: translateY(2px);
  box-shadow: 0 2px 0 0 oklch(from oklch(var(--p)) calc(l - 0.1) c h);
}

/* Emoji Picker Styling - Match daisyUI theme */
.EmojiPickerReact {
  border: none !important;
  background-color: oklch(var(--b1)) !important;
}

.EmojiPickerReact .epr-search-container input {
  font-family: var(--font-nunito) !important;
  font-size: 0.875rem !important;
  background-color: oklch(var(--b2)) !important;
  border: 1px solid oklch(var(--b3)) !important;
  border-radius: var(--radius-md) !important;
  color: oklch(var(--bc)) !important;
  padding: 0.5rem 0.75rem 0.5rem 2.25rem !important;
}

.EmojiPickerReact .epr-search-container input::placeholder {
  color: oklch(var(--bc) / 0.5) !important;
}

.EmojiPickerReact .epr-search-container input:focus {
  outline: none !important;
  border-color: oklch(var(--p)) !important;
  box-shadow: 0 0 0 2px oklch(var(--p) / 0.1) !important;
}
```

#### 1.4 Create Toast Provider
**File:** `app/shared/components/ToastProvider.tsx`

```tsx
'use client';

import { Toaster } from 'react-hot-toast';
import { useTheme } from 'next-themes';

export function ToastProvider() {
  const { theme } = useTheme();

  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3000,
        style: {
          background: theme === 'dark' ? 'oklch(0.28 0.03 260)' : 'oklch(0.99 0 0)',
          color: theme === 'dark' ? 'oklch(0.97 0.01 70)' : 'oklch(0.15 0.08 260)',
          border: `1px solid ${theme === 'dark' ? 'oklch(0.38 0.02 260)' : 'oklch(0.88 0.01 250)'}`,
          borderRadius: '1rem',
          fontSize: '1rem',
          fontFamily: 'var(--font-nunito), sans-serif',
        },
        success: {
          iconTheme: {
            primary: 'oklch(0.66 0.13 150)',
            secondary: 'white',
          },
        },
        error: {
          iconTheme: {
            primary: 'oklch(0.577 0.245 27.325)',
            secondary: 'white',
          },
        },
      }}
    />
  );
}
```

#### 1.5 Update App Layout
**File:** `app/app/layout.tsx`

Remove MantineProvider, add ToastProvider:

```tsx
import { ToastProvider } from '@/shared/components/ToastProvider';
import { ThemeProvider } from 'next-themes';
import { TRPCProvider } from '@/lib/trpc/Provider';
import { SessionProvider } from '@/lib/auth/SessionProvider';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <SessionProvider>
            <TRPCProvider>
              <ToastProvider />
              {children}
            </TRPCProvider>
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
```

#### 1.6 Delete Mantine Theme Files
- Delete `app/lib/theme/ThemeProvider.tsx` (Mantine-specific)

### Validation
- Run dev server: `npm run dev`
- Verify no console errors
- Check that existing Mantine components still render (they coexist temporarily)
- Verify dark mode toggle works with daisyUI themes

### Completion Criteria
- ✅ daisyUI installed and configured
- ✅ Custom oklch colors mapped to daisyUI themes
- ✅ Toast provider functional
- ✅ No Mantine provider in app
- ✅ Dev server runs without errors

---

## Phase 2: Core Layout Components

**Goal:** Replace simple layout primitives (Stack, Group, Divider, Text)

### Components to Migrate

#### 2.1 Stack Component
**File:** `app/shared/ui/stack.tsx`

**Current (Mantine):**
```tsx
import { Stack as MantineStack, StackProps } from '@mantine/core';
export const Stack = MantineStack;
```

**New (daisyUI):**
```tsx
import { cn } from '@/lib/utils';
import React from 'react';

export interface StackProps extends React.HTMLAttributes<HTMLDivElement> {
  gap?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between' | 'around';
}

const gapMap = {
  xs: 'gap-1',
  sm: 'gap-2',
  md: 'gap-4',
  lg: 'gap-6',
  xl: 'gap-8',
};

const alignMap = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
};

const justifyMap = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
  around: 'justify-around',
};

export const Stack = React.forwardRef<HTMLDivElement, StackProps>(
  ({ gap = 'md', align = 'stretch', justify = 'start', className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col',
          gapMap[gap],
          alignMap[align],
          justifyMap[justify],
          className
        )}
        {...props}
      />
    );
  }
);
Stack.displayName = 'Stack';
```

#### 2.2 Group Component
**File:** `app/shared/ui/group.tsx`

**New (daisyUI):**
```tsx
import { cn } from '@/lib/utils';
import React from 'react';

export interface GroupProps extends React.HTMLAttributes<HTMLDivElement> {
  gap?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between' | 'around';
  wrap?: 'wrap' | 'nowrap';
}

const gapMap = {
  xs: 'gap-1',
  sm: 'gap-2',
  md: 'gap-4',
  lg: 'gap-6',
  xl: 'gap-8',
};

const alignMap = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
};

const justifyMap = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
  around: 'justify-around',
};

export const Group = React.forwardRef<HTMLDivElement, GroupProps>(
  (
    { gap = 'md', align = 'center', justify = 'start', wrap = 'nowrap', className, ...props },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-row',
          gapMap[gap],
          alignMap[align],
          justifyMap[justify],
          wrap === 'wrap' ? 'flex-wrap' : 'flex-nowrap',
          className
        )}
        {...props}
      />
    );
  }
);
Group.displayName = 'Group';
```

#### 2.3 Divider Component
**File:** `app/shared/ui/divider.tsx`

**New (daisyUI):**
```tsx
import { cn } from '@/lib/utils';
import React from 'react';

export interface DividerProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: 'horizontal' | 'vertical';
  label?: string;
}

export const Divider = React.forwardRef<HTMLDivElement, DividerProps>(
  ({ orientation = 'horizontal', label, className, ...props }, ref) => {
    if (label) {
      return (
        <div
          ref={ref}
          className={cn('divider', className)}
          {...props}
        >
          {label}
        </div>
      );
    }

    return (
      <div
        ref={ref}
        className={cn(
          'divider',
          orientation === 'vertical' && 'divider-horizontal',
          className
        )}
        {...props}
      />
    );
  }
);
Divider.displayName = 'Divider';
```

#### 2.4 Text Component
**File:** `app/shared/ui/text.tsx`

**New (daisyUI):**
```tsx
import { cn } from '@/lib/utils';
import React from 'react';

export interface TextProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  variant?: 'default' | 'muted' | 'primary' | 'secondary' | 'accent';
  as?: 'span' | 'p' | 'div' | 'label';
}

const sizeMap = {
  xs: 'text-xs',
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-lg',
  xl: 'text-xl',
};

const weightMap = {
  normal: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
};

const variantMap = {
  default: 'text-base-content',
  muted: 'text-base-content/60',
  primary: 'text-primary',
  secondary: 'text-secondary',
  accent: 'text-accent',
};

export const Text = React.forwardRef<HTMLElement, TextProps>(
  (
    { size = 'md', weight = 'normal', variant = 'default', as = 'span', className, ...props },
    ref
  ) => {
    const Component = as;

    return (
      <Component
        ref={ref as any}
        className={cn(sizeMap[size], weightMap[weight], variantMap[variant], className)}
        {...props}
      />
    );
  }
);
Text.displayName = 'Text';
```

### Validation
- BrowserMCP screenshot tests of pages using Stack/Group/Divider/Text
- Verify spacing is consistent with previous Mantine versions
- Check dark mode rendering

### Completion Criteria
- ✅ Stack, Group, Divider, Text use no Mantine code
- ✅ All usages render identically
- ✅ No regressions in spacing/alignment

---

## Phase 3: Core Interactive Components

**Goal:** Replace Button, Badge, Avatar, Checkbox, Radio

### Components to Migrate

#### 3.1 Button Component
**File:** `app/shared/ui/button.tsx`

**Current:** Custom 3D shadow button with Mantine base
**New:** daisyUI button with custom 3D effects

```tsx
import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'btn font-heading font-semibold transition-all duration-150 ease-out',
  {
    variants: {
      variant: {
        default:
          'btn-primary btn-3d btn-3d-primary',
        destructive:
          'btn-error shadow-[0_4px_0_0_oklch(from_oklch(var(--er))_calc(l_-_0.1)_c_h)] hover:shadow-[0_6px_0_0_oklch(from_oklch(var(--er))_calc(l_-_0.1)_c_h)] active:shadow-[0_2px_0_0_oklch(from_oklch(var(--er))_calc(l_-_0.1)_c_h)] hover:-translate-y-0.5 active:translate-y-0.5',
        outline: 'btn-outline',
        secondary: 'btn-secondary',
        ghost: 'btn-ghost',
        link: 'btn-link',
      },
      size: {
        default: 'btn-md',
        sm: 'btn-sm',
        lg: 'btn-lg',
        icon: 'btn-square btn-md',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
```

#### 3.2 Badge Component
**File:** `app/shared/ui/badge.tsx`

```tsx
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva('badge font-bold uppercase', {
  variants: {
    variant: {
      default: 'badge-neutral',
      secondary: 'badge-secondary',
      destructive: 'badge-error',
      outline: 'badge-outline',
      success: 'badge-success',
      primary: 'badge-primary',
      warning: 'badge-warning',
      info: 'badge-info',
    },
    size: {
      default: 'badge-md',
      sm: 'badge-sm',
      lg: 'badge-lg',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
});

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}

export { Badge, badgeVariants };
```

#### 3.3 Avatar Component
**File:** `app/shared/ui/avatar.tsx`

```tsx
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const avatarVariants = cva('avatar', {
  variants: {
    size: {
      default: 'w-12 h-12',
      sm: 'w-8 h-8',
      lg: 'w-16 h-16',
      xl: 'w-24 h-24',
      xxl: 'w-32 h-32',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

export interface AvatarProps extends VariantProps<typeof avatarVariants> {
  src?: string;
  alt?: string;
  fallback?: string;
  className?: string;
}

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ src, alt, fallback, size, className }, ref) => {
    const [imageError, setImageError] = React.useState(false);

    const showFallback = !src || imageError;

    return (
      <div ref={ref} className={cn(avatarVariants({ size }), className)}>
        <div
          className={cn(
            'rounded-full border-2 border-base-300 shadow-sm',
            avatarVariants({ size })
          )}
        >
          {showFallback ? (
            <div className="flex h-full w-full items-center justify-center bg-primary text-primary-content font-bold">
              {fallback || '?'}
            </div>
          ) : (
            <img
              src={src}
              alt={alt || 'Avatar'}
              onError={() => setImageError(true)}
              className="rounded-full object-cover"
            />
          )}
        </div>
      </div>
    );
  }
);
Avatar.displayName = 'Avatar';
```

#### 3.4 Checkbox Component
**File:** `app/shared/ui/checkbox.tsx`

```tsx
import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  onCheckedChange?: (checked: boolean) => void;
}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, onCheckedChange, onChange, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(e);
      onCheckedChange?.(e.target.checked);
    };

    return (
      <input
        type="checkbox"
        className={cn('checkbox checkbox-primary', className)}
        ref={ref}
        onChange={handleChange}
        {...props}
      />
    );
  }
);
Checkbox.displayName = 'Checkbox';

export { Checkbox };
```

#### 3.5 Radio Component
**File:** `app/shared/ui/radio.tsx`

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

export interface RadioProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Radio = React.forwardRef<HTMLInputElement, RadioProps>(({ className, ...props }, ref) => {
  return (
    <input type="radio" className={cn('radio radio-primary', className)} ref={ref} {...props} />
  );
});
Radio.displayName = 'Radio';

const RadioGroup = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { orientation?: 'horizontal' | 'vertical' }
>(({ className, orientation = 'vertical', ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'flex gap-4',
        orientation === 'vertical' ? 'flex-col' : 'flex-row flex-wrap',
        className
      )}
      {...props}
    />
  );
});
RadioGroup.displayName = 'RadioGroup';

export { Radio, RadioGroup };
```

### Testing Focus
- Button 3D effects (hover, active states)
- Badge color variants
- Avatar fallback behavior
- Checkbox/Radio form integration

### Completion Criteria
- ✅ No Mantine imports in Button, Badge, Avatar, Checkbox, Radio
- ✅ 3D button effects preserved
- ✅ All variants render correctly
- ✅ Form integration works with React Hook Form

---

## Phase 4: Form Components

**Goal:** Replace Input, Textarea, Select, Label components

### Components to Migrate

#### 4.1 Input Component
**File:** `app/shared/ui/input.tsx`

```tsx
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const inputVariants = cva('input input-bordered w-full', {
  variants: {
    inputSize: {
      sm: 'input-sm text-sm',
      default: 'input-md text-base',
      lg: 'input-lg text-lg',
    },
    variant: {
      default: '',
      error: 'input-error',
      success: 'input-success',
    },
  },
  defaultVariants: {
    inputSize: 'default',
    variant: 'default',
  },
});

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, inputSize, variant, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(inputVariants({ inputSize, variant }), className)}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };
```

#### 4.2 Textarea Component
**File:** `app/shared/ui/textarea.tsx`

```tsx
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const textareaVariants = cva('textarea textarea-bordered w-full', {
  variants: {
    textareaSize: {
      sm: 'textarea-sm text-sm',
      default: 'textarea-md text-base',
      lg: 'textarea-lg text-lg',
    },
    variant: {
      default: '',
      error: 'textarea-error',
      success: 'textarea-success',
    },
  },
  defaultVariants: {
    textareaSize: 'default',
    variant: 'default',
  },
});

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof textareaVariants> {
  minRows?: number;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, textareaSize, variant, minRows = 3, ...props }, ref) => {
    return (
      <textarea
        className={cn(textareaVariants({ textareaSize, variant }), className)}
        ref={ref}
        rows={minRows}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
```

#### 4.3 Select Component
**File:** `app/shared/ui/select.tsx`

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options?: Array<{ value: string; label: string }>;
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, options, children, ...props }, ref) => {
    return (
      <div className="relative w-full">
        <select className={cn('select select-bordered w-full', className)} ref={ref} {...props}>
          {options
            ? options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))
            : children}
        </select>
      </div>
    );
  }
);
Select.displayName = 'Select';

export { Select };
```

#### 4.4 Label Component
**File:** `app/shared/ui/label.tsx`

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {}

const Label = React.forwardRef<HTMLLabelElement, LabelProps>(({ className, ...props }, ref) => {
  return <label ref={ref} className={cn('label', className)} {...props} />;
});
Label.displayName = 'Label';

export { Label };
```

#### 4.5 Create FormField Helper Component
**File:** `app/shared/ui/form-field.tsx`

This addresses the research finding about standardizing form fields:

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';
import { Label } from './label';

export interface FormFieldProps {
  label?: string;
  description?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}

export const FormField = React.forwardRef<HTMLDivElement, FormFieldProps>(
  ({ label, description, error, required, htmlFor, className, children }, ref) => {
    return (
      <div ref={ref} className={cn('form-control w-full', className)}>
        {label && (
          <Label htmlFor={htmlFor} className="label">
            <span className="label-text">
              {label}
              {required && <span className="text-error ml-1">*</span>}
            </span>
          </Label>
        )}
        {children}
        {(description || error) && (
          <Label className="label">
            {error ? (
              <span className="label-text-alt text-error">{error}</span>
            ) : description ? (
              <span className="label-text-alt text-base-content/60">{description}</span>
            ) : null}
          </Label>
        )}
      </div>
    );
  }
);
FormField.displayName = 'FormField';
```

### Testing Focus
- Form validation states (error, success)
- Input/Textarea size variants
- Select dropdown rendering
- FormField component integration with React Hook Form

### Completion Criteria
- ✅ All form components use daisyUI
- ✅ FormField component created and tested
- ✅ React Hook Form integration works
- ✅ Validation errors display correctly

---

## Phase 5: Card, Modal, and Complex Components

**Goal:** Replace Card, Modal, Tooltip, Skeleton, and other complex components

### Components to Migrate

#### 5.1 Card Component
**File:** `app/shared/ui/card.tsx`

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'card bg-base-100 shadow-sm transition-transform duration-200 ease-out hover:-translate-y-1',
        className
      )}
      {...props}
    />
  )
);
Card.displayName = 'Card';

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('card-body pb-0', className)} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3 ref={ref} className={cn('card-title font-heading', className)} {...props} />
  )
);
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn('text-base-content/60 text-sm', className)} {...props} />
));
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn('card-body', className)} {...props} />
);
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('card-actions justify-end', className)} {...props} />
  )
);
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
```

#### 5.2 Modal Component
**File:** `app/shared/ui/modal.tsx`

```tsx
'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ModalProps {
  opened: boolean;
  onClose: () => void;
  title?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  centered?: boolean;
  children: React.ReactNode;
  className?: string;
}

const sizeMap = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
};

export const Modal = React.forwardRef<HTMLDivElement, ModalProps>(
  ({ opened, onClose, title, size = 'md', centered = true, children, className }, ref) => {
    React.useEffect(() => {
      if (opened) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
      return () => {
        document.body.style.overflow = '';
      };
    }, [opened]);

    if (!opened) return null;

    return (
      <div className="modal modal-open">
        <div ref={ref} className={cn('modal-box', sizeMap[size], className)}>
          {title && (
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold font-heading">{title}</h3>
              <button
                onClick={onClose}
                className="btn btn-sm btn-circle btn-ghost"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {children}
        </div>
        <div className="modal-backdrop" onClick={onClose}>
          <button>close</button>
        </div>
      </div>
    );
  }
);
Modal.displayName = 'Modal';

export const ModalHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('mb-4', className)} {...props} />
  )
);
ModalHeader.displayName = 'ModalHeader';

export const ModalTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3 ref={ref} className={cn('text-lg font-bold font-heading', className)} {...props} />
));
ModalTitle.displayName = 'ModalTitle';

export const ModalDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn('text-sm text-base-content/60', className)} {...props} />
));
ModalDescription.displayName = 'ModalDescription';

export const ModalFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('modal-action', className)} {...props} />
  )
);
ModalFooter.displayName = 'ModalFooter';
```

#### 5.3 Tooltip Component
**File:** `app/shared/ui/tooltip.tsx`

```tsx
'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TooltipProps {
  label: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  children: React.ReactElement;
  className?: string;
}

const positionMap = {
  top: 'tooltip-top',
  bottom: 'tooltip-bottom',
  left: 'tooltip-left',
  right: 'tooltip-right',
};

export const Tooltip = ({ label, position = 'top', children, className }: TooltipProps) => {
  return (
    <div className={cn('tooltip', positionMap[position], className)} data-tip={label}>
      {children}
    </div>
  );
};
```

#### 5.4 Skeleton Component
**File:** `app/shared/ui/skeleton.tsx`

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  width?: string | number;
  height?: string | number;
  circle?: boolean;
}

const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, width, height, circle, style, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('skeleton', circle && 'rounded-full', className)}
        style={{
          width: typeof width === 'number' ? `${width}px` : width,
          height: typeof height === 'number' ? `${height}px` : height,
          ...style,
        }}
        {...props}
      />
    );
  }
);
Skeleton.displayName = 'Skeleton';

export { Skeleton };
```

#### 5.5 Create ConfirmModal Helper
**File:** `app/shared/ui/confirm-modal.tsx`

This replaces `@mantine/modals` confirm functionality:

```tsx
'use client';

import * as React from 'react';
import { Modal, ModalFooter } from './modal';
import { Button } from './button';

export interface ConfirmModalProps {
  opened: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  children: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: 'default' | 'destructive';
  loading?: boolean;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  opened,
  onClose,
  onConfirm,
  title,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'default',
  loading = false,
}) => {
  const [isLoading, setIsLoading] = React.useState(false);

  const handleConfirm = async () => {
    setIsLoading(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal opened={opened} onClose={onClose} title={title}>
      <div className="py-4">{children}</div>
      <ModalFooter>
        <Button variant="ghost" onClick={onClose} disabled={isLoading || loading}>
          {cancelLabel}
        </Button>
        <Button
          variant={confirmVariant}
          onClick={handleConfirm}
          disabled={isLoading || loading}
          className={isLoading || loading ? 'loading' : ''}
        >
          {confirmLabel}
        </Button>
      </ModalFooter>
    </Modal>
  );
};
```

#### 5.6 Create useConfirmModal Hook
**File:** `app/shared/hooks/useConfirmModal.tsx`

```tsx
'use client';

import * as React from 'react';

export interface ConfirmModalState {
  opened: boolean;
  title: string;
  message: React.ReactNode;
  onConfirm: () => void | Promise<void>;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: 'default' | 'destructive';
}

export const useConfirmModal = () => {
  const [state, setState] = React.useState<ConfirmModalState | null>(null);

  const openConfirmModal = React.useCallback(
    (options: Omit<ConfirmModalState, 'opened'>) => {
      setState({
        opened: true,
        ...options,
      });
    },
    []
  );

  const closeModal = React.useCallback(() => {
    setState(null);
  }, []);

  return {
    confirmModalState: state,
    openConfirmModal,
    closeConfirmModal: closeModal,
  };
};
```

### Testing Focus
- Card hover animations
- Modal overlay/backdrop
- Confirm modal flow
- Tooltip positioning
- Skeleton loading states

### Completion Criteria
- ✅ Card, Modal, Tooltip, Skeleton use daisyUI
- ✅ ConfirmModal helper created
- ✅ useConfirmModal hook functional
- ✅ All modal confirmations work

---

## Phase 6: Notifications & Remaining Components

**Goal:** Replace @mantine/notifications, migrate remaining UI components

### Tasks

#### 6.1 Create Toast Utility
**File:** `app/shared/lib/toast.ts`

```tsx
import toast from 'react-hot-toast';

export const showNotification = ({
  title,
  message,
  color,
}: {
  title?: string;
  message: string;
  color?: 'success' | 'error' | 'info' | 'warning';
}) => {
  const content = title ? `${title}: ${message}` : message;

  switch (color) {
    case 'success':
      toast.success(content);
      break;
    case 'error':
      toast.error(content);
      break;
    default:
      toast(content);
  }
};

// Backward compatibility with @mantine/notifications API
export const notifications = {
  show: showNotification,
};
```

#### 6.2 Progress Component
**File:** `app/shared/ui/progress.tsx`

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ProgressProps extends React.HTMLAttributes<HTMLProgressElement> {
  value?: number;
  max?: number;
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'error';
}

const variantMap = {
  default: '',
  primary: 'progress-primary',
  secondary: 'progress-secondary',
  success: 'progress-success',
  error: 'progress-error',
};

const Progress = React.forwardRef<HTMLProgressElement, ProgressProps>(
  ({ className, value, max = 100, variant = 'primary', ...props }, ref) => {
    return (
      <progress
        ref={ref}
        className={cn('progress w-full', variantMap[variant], className)}
        value={value}
        max={max}
        {...props}
      />
    );
  }
);
Progress.displayName = 'Progress';

export { Progress };
```

#### 6.3 Loader Component
**File:** `app/shared/ui/loader.tsx`

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

export interface LoaderProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  variant?: 'spinner' | 'dots' | 'ring' | 'ball' | 'bars' | 'infinity';
  className?: string;
}

const sizeMap = {
  xs: 'loading-xs',
  sm: 'loading-sm',
  md: 'loading-md',
  lg: 'loading-lg',
};

const variantMap = {
  spinner: 'loading-spinner',
  dots: 'loading-dots',
  ring: 'loading-ring',
  ball: 'loading-ball',
  bars: 'loading-bars',
  infinity: 'loading-infinity',
};

export const Loader: React.FC<LoaderProps> = ({
  size = 'md',
  variant = 'spinner',
  className,
}) => {
  return <span className={cn('loading', sizeMap[size], variantMap[variant], className)} />;
};
```

#### 6.4 Switch Component
**File:** `app/shared/ui/switch.tsx`

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  onCheckedChange?: (checked: boolean) => void;
}

const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(
  ({ className, onCheckedChange, onChange, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(e);
      onCheckedChange?.(e.target.checked);
    };

    return (
      <input
        type="checkbox"
        className={cn('toggle toggle-primary', className)}
        ref={ref}
        onChange={handleChange}
        {...props}
      />
    );
  }
);
Switch.displayName = 'Switch';

export { Switch };
```

#### 6.5 Tabs Component
**File:** `app/shared/ui/tabs.tsx`

```tsx
'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface TabsContextValue {
  value: string;
  onValueChange: (value: string) => void;
}

const TabsContext = React.createContext<TabsContextValue | undefined>(undefined);

export interface TabsProps {
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ value, onValueChange, children, className }) => {
  return (
    <TabsContext.Provider value={{ value, onValueChange }}>
      <div className={cn('w-full', className)}>{children}</div>
    </TabsContext.Provider>
  );
};

export const TabsList = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('tabs tabs-boxed', className)} role="tablist" {...props} />
  )
);
TabsList.displayName = 'TabsList';

export interface TabsTabProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
}

export const TabsTab = React.forwardRef<HTMLButtonElement, TabsTabProps>(
  ({ value, className, children, ...props }, ref) => {
    const context = React.useContext(TabsContext);
    if (!context) throw new Error('TabsTab must be used within Tabs');

    const isActive = context.value === value;

    return (
      <button
        ref={ref}
        role="tab"
        className={cn('tab', isActive && 'tab-active', className)}
        onClick={() => context.onValueChange(value)}
        {...props}
      >
        {children}
      </button>
    );
  }
);
TabsTab.displayName = 'TabsTab';

export interface TabsPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
}

export const TabsPanel = React.forwardRef<HTMLDivElement, TabsPanelProps>(
  ({ value, className, children, ...props }, ref) => {
    const context = React.useContext(TabsContext);
    if (!context) throw new Error('TabsPanel must be used within Tabs');

    if (context.value !== value) return null;

    return (
      <div ref={ref} role="tabpanel" className={cn('pt-4', className)} {...props}>
        {children}
      </div>
    );
  }
);
TabsPanel.displayName = 'TabsPanel';
```

#### 6.6 Menu Component
**File:** `app/shared/ui/menu.tsx`

```tsx
'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export const Menu = React.forwardRef<HTMLUListElement, React.HTMLAttributes<HTMLUListElement>>(
  ({ className, ...props }, ref) => (
    <ul ref={ref} className={cn('menu bg-base-100 rounded-box', className)} {...props} />
  )
);
Menu.displayName = 'Menu';

export const MenuItem = React.forwardRef<HTMLLIElement, React.HTMLAttributes<HTMLLIElement>>(
  ({ className, ...props }, ref) => <li ref={ref} className={className} {...props} />
);
MenuItem.displayName = 'MenuItem';

export const MenuLabel = React.forwardRef<
  HTMLLIElement,
  React.HTMLAttributes<HTMLLIElement>
>(({ className, children, ...props }, ref) => (
  <li ref={ref} className={cn('menu-title', className)} {...props}>
    <span>{children}</span>
  </li>
));
MenuLabel.displayName = 'MenuLabel';

export const MenuDivider = () => <li><hr /></li>;
MenuDivider.displayName = 'MenuDivider';
```

#### 6.7 Popover Component
**File:** `app/shared/ui/popover.tsx`

```tsx
'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface PopoverProps {
  children: React.ReactNode;
  content: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

const positionMap = {
  top: 'dropdown-top',
  bottom: 'dropdown-bottom',
  left: 'dropdown-left',
  right: 'dropdown-right',
};

export const Popover: React.FC<PopoverProps> = ({
  children,
  content,
  position = 'bottom',
  className,
}) => {
  return (
    <div className={cn('dropdown', positionMap[position], className)}>
      <div tabIndex={0} role="button">
        {children}
      </div>
      <div tabIndex={0} className="dropdown-content z-[1] card card-compact bg-base-100 shadow">
        <div className="card-body">{content}</div>
      </div>
    </div>
  );
};
```

### Global Find & Replace

#### 6.8 Replace all notification calls
Find: `notifications.show(`
Replace with import from: `@/shared/lib/toast`

#### 6.9 Replace all modal confirm calls
Find: `modals.openConfirmModal(`
Replace with: `openConfirmModal(` using the useConfirmModal hook

### Testing Focus
- Toast notifications appear correctly
- Progress bars render with correct values
- Loader animations work
- Switch toggle functionality
- Tabs navigation
- Menu dropdown behavior
- Popover positioning

### Completion Criteria
- ✅ All notification calls use react-hot-toast
- ✅ All confirm modals use ConfirmModal component
- ✅ Progress, Loader, Switch, Tabs, Menu, Popover use daisyUI
- ✅ No @mantine/notifications imports remain

---

## Phase 7: Complex Components & Cleanup

**Goal:** Migrate DateRangePicker, AvatarStack, custom components, remove all Mantine code

### Tasks

#### 7.1 DateRangePicker Component
**File:** `app/shared/ui/date-range-picker.tsx`

This is the most complex migration. Use react-day-picker instead of @mantine/dates:

```tsx
'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { Calendar as CalendarIcon } from 'lucide-react';
import { DateRange, DayPicker } from 'react-day-picker';
import { cn } from '@/lib/utils';
import { Popover } from './popover';
import { Button } from './button';
import { Input } from './input';
import 'react-day-picker/dist/style.css';

export interface DateRangePickerProps {
  value?: DateRange;
  onChange?: (value: DateRange | undefined) => void;
  placeholder?: string;
  className?: string;
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  value,
  onChange,
  placeholder = 'Pick a date range',
  className,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);

  const displayValue = React.useMemo(() => {
    if (value?.from) {
      if (value.to) {
        return `${format(value.from, 'MMM dd, yyyy')} - ${format(value.to, 'MMM dd, yyyy')}`;
      }
      return format(value.from, 'MMM dd, yyyy');
    }
    return '';
  }, [value]);

  return (
    <Popover
      content={
        <DayPicker
          mode="range"
          selected={value}
          onSelect={onChange}
          numberOfMonths={2}
          className="p-3"
        />
      }
      position="bottom"
      className={className}
    >
      <div className="relative w-full">
        <Input
          value={displayValue}
          placeholder={placeholder}
          readOnly
          className="cursor-pointer pr-10"
        />
        <CalendarIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/60" />
      </div>
    </Popover>
  );
};
```

#### 7.2 AvatarStack Component
**File:** `app/shared/ui/avatar-stack.tsx`

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarProps } from './avatar';

export interface AvatarStackProps {
  avatars: Array<AvatarProps & { key: string }>;
  max?: number;
  size?: AvatarProps['size'];
  className?: string;
}

export const AvatarStack: React.FC<AvatarStackProps> = ({
  avatars,
  max = 5,
  size = 'default',
  className,
}) => {
  const displayedAvatars = avatars.slice(0, max);
  const remainingCount = avatars.length - max;

  return (
    <div className={cn('avatar-group -space-x-4', className)}>
      {displayedAvatars.map((avatar) => (
        <Avatar key={avatar.key} {...avatar} size={size} />
      ))}
      {remainingCount > 0 && (
        <div className="avatar placeholder">
          <div className="bg-neutral text-neutral-content w-12">
            <span>+{remainingCount}</span>
          </div>
        </div>
      )}
    </div>
  );
};
```

#### 7.3 Empty Component
**File:** `app/shared/ui/empty.tsx`

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

export interface EmptyProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const Empty: React.FC<EmptyProps> = ({ title, description, icon, action, className }) => {
  return (
    <div className={cn('flex flex-col items-center justify-center py-12 text-center', className)}>
      {icon && <div className="mb-4 text-base-content/40">{icon}</div>}
      {title && <h3 className="text-lg font-semibold font-heading mb-2">{title}</h3>}
      {description && <p className="text-base-content/60 mb-4 max-w-sm">{description}</p>}
      {action && <div>{action}</div>}
    </div>
  );
};
```

#### 7.4 SaveIndicator Components
**File:** `app/shared/ui/save-indicator.tsx`

```tsx
import * as React from 'react';
import { Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SaveIndicatorProps {
  status: 'idle' | 'saving' | 'saved' | 'error';
  className?: string;
}

export const SaveIndicator: React.FC<SaveIndicatorProps> = ({ status, className }) => {
  if (status === 'idle') return null;

  return (
    <div className={cn('flex items-center gap-2 text-sm', className)}>
      {status === 'saving' && (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Saving...</span>
        </>
      )}
      {status === 'saved' && (
        <>
          <Check className="h-4 w-4 text-success" />
          <span className="text-success">Saved</span>
        </>
      )}
      {status === 'error' && (
        <>
          <span className="text-error">Error saving</span>
        </>
      )}
    </div>
  );
};
```

**File:** `app/shared/ui/floating-save-indicator.tsx`

```tsx
import * as React from 'react';
import { SaveIndicator, SaveIndicatorProps } from './save-indicator';
import { cn } from '@/lib/utils';

export const FloatingSaveIndicator: React.FC<SaveIndicatorProps> = ({ status, className }) => {
  return (
    <div className={cn('fixed bottom-4 right-4 z-50', className)}>
      <div className="bg-base-100 border border-base-300 rounded-box shadow-lg px-4 py-2">
        <SaveIndicator status={status} />
      </div>
    </div>
  );
};
```

#### 7.5 ActionIcon Component
**File:** `app/shared/ui/action-icon.tsx`

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ActionIconProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
}

const variantMap = {
  default: 'btn-primary',
  ghost: 'btn-ghost',
  outline: 'btn-outline',
};

const sizeMap = {
  sm: 'btn-sm',
  md: 'btn-md',
  lg: 'btn-lg',
};

export const ActionIcon = React.forwardRef<HTMLButtonElement, ActionIconProps>(
  ({ variant = 'ghost', size = 'md', className, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn('btn btn-square', variantMap[variant], sizeMap[size], className)}
        {...props}
      />
    );
  }
);
ActionIcon.displayName = 'ActionIcon';
```

#### 7.6 Image Component
**File:** `app/shared/ui/image.tsx`

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallback?: React.ReactNode;
}

export const Image = React.forwardRef<HTMLImageElement, ImageProps>(
  ({ className, fallback, onError, ...props }, ref) => {
    const [hasError, setHasError] = React.useState(false);

    const handleError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
      setHasError(true);
      onError?.(e);
    };

    if (hasError && fallback) {
      return <div className={className}>{fallback}</div>;
    }

    return <img ref={ref} className={cn('object-cover', className)} onError={handleError} {...props} />;
  }
);
Image.displayName = 'Image';
```

#### 7.7 FileButton Component
**File:** `app/shared/ui/file-button.tsx`

```tsx
'use client';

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
```

#### 7.8 Slider Component
**File:** `app/shared/ui/slider.tsx`

```tsx
import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  variant?: 'primary' | 'secondary' | 'accent';
}

const variantMap = {
  primary: 'range-primary',
  secondary: 'range-secondary',
  accent: 'range-accent',
};

export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
  ({ variant = 'primary', className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        type="range"
        className={cn('range', variantMap[variant], className)}
        {...props}
      />
    );
  }
);
Slider.displayName = 'Slider';
```

### 7.9 Remove Mantine Dependencies

**File:** `app/package.json`

Remove:
```json
"@mantine/core": "^8.3.8",
"@mantine/dates": "^8.3.8",
"@mantine/form": "^8.3.8",
"@mantine/hooks": "^8.3.8",
"@mantine/modals": "^8.3.8",
"@mantine/notifications": "^8.3.8"
```

Run:
```bash
cd app
npm uninstall @mantine/core @mantine/dates @mantine/form @mantine/hooks @mantine/modals @mantine/notifications
npm install
```

### 7.10 Delete Obsolete Files

Delete:
- `app/shared/ui/input-mantine.tsx`
- `app/shared/ui/textarea-mantine.tsx`
- `app/shared/ui/label-mantine.tsx`
- Any Mantine theme configuration files

### 7.11 Update Shared UI Index
**File:** `app/shared/ui/index.ts`

Ensure all new daisyUI components are exported:

```ts
export * from './avatar';
export * from './avatar-stack';
export * from './badge';
export * from './button';
export * from './card';
export * from './checkbox';
export * from './confirm-modal';
export * from './date-range-picker';
export * from './divider';
export * from './empty';
export * from './form-field';
export * from './group';
export * from './input';
export * from './label';
export * from './loader';
export * from './menu';
export * from './modal';
export * from './popover';
export * from './progress';
export * from './radio';
export * from './save-indicator';
export * from './floating-save-indicator';
export * from './select';
export * from './skeleton';
export * from './slider';
export * from './stack';
export * from './switch';
export * from './tabs';
export * from './text';
export * from './textarea';
export * from './tooltip';
export * from './action-icon';
export * from './file-button';
export * from './image';
```

### 7.12 Update Page Components

Go through each page component and:
1. Replace `modals.openConfirmModal` with `useConfirmModal` hook
2. Replace `notifications.show` with `showNotification` from `@/shared/lib/toast`
3. Update any Mantine-specific props to daisyUI equivalents
4. Test with BrowserMCP

**Example replacement:**

**Before:**
```tsx
import { modals } from '@mantine/modals';
import { notifications } from '@mantine/notifications';

// In component
modals.openConfirmModal({
  title: 'Delete Item',
  children: 'Are you sure?',
  labels: { confirm: 'Delete', cancel: 'Cancel' },
  confirmProps: { color: 'red' },
  onConfirm: async () => {
    await deleteItem();
    notifications.show({ message: 'Deleted!' });
  },
});
```

**After:**
```tsx
import { useConfirmModal } from '@/shared/hooks/useConfirmModal';
import { showNotification } from '@/shared/lib/toast';
import { ConfirmModal } from '@/shared/ui';

// In component
const { confirmModalState, openConfirmModal, closeConfirmModal } = useConfirmModal();

openConfirmModal({
  title: 'Delete Item',
  message: 'Are you sure?',
  confirmLabel: 'Delete',
  confirmVariant: 'destructive',
  onConfirm: async () => {
    await deleteItem();
    showNotification({ message: 'Deleted!', color: 'success' });
  },
});

// In JSX
{confirmModalState && (
  <ConfirmModal
    opened={confirmModalState.opened}
    onClose={closeConfirmModal}
    onConfirm={confirmModalState.onConfirm}
    title={confirmModalState.title}
    confirmLabel={confirmModalState.confirmLabel}
    confirmVariant={confirmModalState.confirmVariant}
  >
    {confirmModalState.message}
  </ConfirmModal>
)}
```

### 7.13 Validate Custom Animations

Ensure all custom CSS animations still work:
- Card hover lift effect
- Button 3D shadow on hover/active
- Emoji picker styling
- Smooth transitions

### Testing Focus
- DateRangePicker calendar functionality
- All confirm modal flows
- Toast notifications across all pages
- File upload with FileButton
- Slider interactions
- Complex page interactions (groups, wishlists, events)

### Completion Criteria
- ✅ All 38 UI components migrated to daisyUI
- ✅ Zero Mantine dependencies in package.json
- ✅ All Mantine imports removed
- ✅ All obsolete files deleted
- ✅ Full app tested with BrowserMCP
- ✅ No console errors or warnings
- ✅ Dark mode works perfectly
- ✅ All features functional

---

## Post-Migration Validation

### BrowserMCP Test Suite

Run comprehensive tests on all major flows:

1. **Authentication**
   - Sign in
   - Email verification flow

2. **Dashboard**
   - Load dashboard
   - Verify welcome banner
   - Check quick actions

3. **Wishlists**
   - Create wishlist
   - Add items
   - Edit items
   - Delete items
   - Filter wishlists

4. **Groups**
   - Create group
   - Join group with code
   - Invite members
   - Manage group settings
   - Leave group

5. **Events**
   - View event
   - Create event

6. **Profile & Account**
   - View profile
   - Edit account settings
   - Upload avatar
   - Change banner

7. **Dark Mode**
   - Toggle theme
   - Verify all components render correctly

### Performance Checks
- Bundle size comparison (before/after)
- Lighthouse scores
- Page load times

### Accessibility Checks
- Keyboard navigation
- Screen reader compatibility
- Color contrast ratios
- Focus indicators

---

## Rollback Plan

If critical issues are discovered:

1. **Partial Rollback:** Use git to revert specific phases
2. **Full Rollback:** Revert entire migration with:
   ```bash
   git revert <migration-start-commit>..<migration-end-commit>
   ```
3. **Keep Changes:** Document issues, fix in follow-up phase

---

## Success Metrics

- ✅ 0 Mantine dependencies remaining
- ✅ 0 console errors in production build
- ✅ 100% feature parity with pre-migration
- ✅ Bundle size reduced by ~200KB (estimated)
- ✅ All BrowserMCP tests passing
- ✅ Dark mode fully functional
- ✅ No legacy/fallback code

---

## Timeline Estimate

- **Phase 1:** 2 hours (Foundation & Setup)
- **Phase 2:** 1 hour (Layout Components)
- **Phase 3:** 3 hours (Core Interactive Components)
- **Phase 4:** 2 hours (Form Components)
- **Phase 5:** 4 hours (Card, Modal, Complex Components)
- **Phase 6:** 3 hours (Notifications & Remaining Components)
- **Phase 7:** 5 hours (Complex Components & Cleanup)
- **Testing:** 4 hours (Comprehensive BrowserMCP validation)

**Total Estimated Time:** 24 hours (3 full dev days)

---

## Notes

- Each phase should be committed separately with tag prefix `[migration]`
- Use BrowserMCP to validate UI after each phase
- Keep dev server running throughout migration for hot reload testing
- Document any unexpected issues in commit messages
- Celebrate when complete! 🎉
