# Builder.io Integration Guide for Adams Family Wishlist

## Project Overview

**Adams Family Wishlist** is a modern wishlist management application built with Next.js 15, React 19, and TypeScript. The application allows users to create and manage wishlists, organize items with drag-and-drop prioritization, collaborate in groups, and claim/reserve items for gift-giving.

**Key User Flows:**
- Personal wishlist creation and management
- Group-based collaborative wishlists with permissions
- Item claiming (dibs) system for gift coordination
- Event-based wishlist organization
- URL metadata fetching for product details
- Image upload with drag-and-drop support
- Real-time comments and reactions on items

---

## Tech Stack

- **Framework:** Next.js 15.1.6 (App Router, React Server Components)
- **React:** 19.2.0
- **TypeScript:** 5.7.3 (strict mode enabled)
- **Styling:** Tailwind CSS v4.0.0
- **Component Library:** Mantine v8.3.7 (used in UNSTYLED mode)
- **Icons:** lucide-react v0.553.0
- **Database:** PostgreSQL with Drizzle ORM
- **Authentication:** Lucia v4
- **Drag-and-Drop:** @dnd-kit
- **Themes:** next-themes (light/dark/system)

---

## Design System

### Color Palette (OKLCH Color Space)

**All colors use CSS custom properties for theme support. NEVER use hardcoded Tailwind colors.**

#### Light Mode
```css
--background: oklch(1 0 0);                    /* Pure white */
--foreground: oklch(0.145 0.007 255.75);       /* Zinc-900 - primary text */
--card: oklch(1 0 0);                          /* White cards */
--card-foreground: oklch(0.145 0.007 255.75);  /* Zinc-900 */
--primary: oklch(0.205 0.014 255.75);          /* Zinc-800 - primary actions */
--primary-foreground: oklch(0.985 0.002 255.75); /* White text on primary */
--secondary: oklch(0.97 0.006 255.75);         /* Zinc-100 - subtle backgrounds */
--secondary-foreground: oklch(0.145 0.007 255.75); /* Zinc-900 */
--muted: oklch(0.97 0.006 255.75);             /* Zinc-100 - disabled/muted */
--muted-foreground: oklch(0.533 0.015 255.75); /* Zinc-500 - secondary text */
--accent: oklch(0.97 0.006 255.75);            /* Zinc-100 - hover states */
--accent-foreground: oklch(0.145 0.007 255.75); /* Zinc-900 */
--border: oklch(0.922 0.004 255.75);           /* Zinc-200 - borders */
--input: oklch(0.922 0.004 255.75);            /* Zinc-200 - input borders */
--ring: oklch(0.145 0.007 255.75);             /* Zinc-900 - focus rings */
```

#### Dark Mode
```css
--background: oklch(0.145 0.007 255.75);       /* Zinc-900 */
--foreground: oklch(0.985 0.002 255.75);       /* Zinc-50 - primary text */
--card: oklch(0.145 0.007 255.75);             /* Zinc-900 */
--card-foreground: oklch(0.985 0.002 255.75);  /* Zinc-50 */
--primary: oklch(0.985 0.002 255.75);          /* Zinc-50 - primary actions */
--primary-foreground: oklch(0.205 0.014 255.75); /* Zinc-800 */
--secondary: oklch(0.269 0.015 255.75);        /* Zinc-700 - subtle backgrounds */
--secondary-foreground: oklch(0.985 0.002 255.75); /* Zinc-50 */
--muted: oklch(0.269 0.015 255.75);            /* Zinc-700 - disabled/muted */
--muted-foreground: oklch(0.703 0.013 255.75); /* Zinc-400 - secondary text */
--accent: oklch(0.269 0.015 255.75);           /* Zinc-700 - hover states */
--accent-foreground: oklch(0.985 0.002 255.75); /* Zinc-50 */
--border: oklch(0.269 0.015 255.75);           /* Zinc-700 - borders */
--input: oklch(0.269 0.015 255.75);            /* Zinc-700 - input borders */
--ring: oklch(0.828 0.008 255.75);             /* Zinc-300 - focus rings */
```

#### Semantic Colors (Same for Light & Dark)
```css
--success: oklch(0.696 0.17 162.48);           /* Green for success states */
--success-foreground: oklch(0.145 0.007 255.75); /* Dark text on success */
--warning: oklch(0.769 0.188 70.08);           /* Yellow for warnings */
--warning-foreground: oklch(0.145 0.007 255.75); /* Dark text on warning */
--destructive: oklch(0.577 0.245 27.325);      /* Red for destructive actions */
--destructive-foreground: oklch(0.985 0.002 255.75); /* Light text on destructive */
--info: oklch(0.488 0.243 264.376);            /* Blue for info */
--info-foreground: oklch(0.985 0.002 255.75);  /* Light text on info */
```

### Typography

**Font Family:** Inter (Google Fonts)
- Variable: `--font-inter`
- Applied: `font-sans` (antialiased)

**Type Scale:**
```css
/* Headings */
.text-4xl { font-size: 2.25rem; line-height: 2.5rem; }      /* Page titles */
.text-2xl { font-size: 1.5rem; line-height: 2rem; }        /* Section titles */
.text-xl { font-size: 1.25rem; line-height: 1.75rem; }     /* Card titles */
.text-lg { font-size: 1.125rem; line-height: 1.75rem; }    /* Large body */

/* Body Text */
.text-base { font-size: 1rem; line-height: 1.5rem; }       /* Mobile body (default) */
.md:text-sm { font-size: 0.875rem; line-height: 1.25rem; } /* Desktop body */
.text-sm { font-size: 0.875rem; line-height: 1.25rem; }    /* Labels, captions */
.text-xs { font-size: 0.75rem; line-height: 1rem; }        /* Tiny text */

/* Font Weights */
.font-bold { font-weight: 700; }       /* Page titles */
.font-semibold { font-weight: 600; }   /* Section titles, active nav */
.font-medium { font-weight: 500; }     /* Labels, buttons */
.font-normal { font-weight: 400; }     /* Body text (default) */
```

**Common Text Patterns:**
```tsx
// Page title
<h1 className="mb-2 text-4xl font-bold">Welcome back!</h1>

// Section heading
<h2 className="mb-4 text-2xl font-semibold">My Wishlists</h2>

// Card title
<h3 className="text-xl font-semibold">Birthday Wishlist</h3>

// Body text with muted color
<p className="text-sm text-muted-foreground">This is a description.</p>

// Label
<label className="text-sm font-medium">Item Name</label>
```

### Spacing System

**Scale (based on Tailwind defaults):**
- `gap-1` = 0.25rem (4px)
- `gap-2` = 0.5rem (8px) - Small gaps, icon spacing
- `gap-3` = 0.75rem (12px) - Mobile nav items
- `gap-4` = 1rem (16px) - Medium gaps, form fields
- `gap-6` = 1.5rem (24px) - Card grids, section spacing
- `gap-8` = 2rem (32px) - Large section gaps

**Padding:**
- `p-1` = 0.25rem (4px) - Tight padding
- `p-3` = 0.75rem (12px) - Input padding
- `p-4` = 1rem (16px) - Button padding
- `p-6` = 1.5rem (24px) - Card padding (standard)
- `p-8` = 2rem (32px) - Page section padding

**Margin:**
- `mb-2` = 0.5rem (8px) - Tight vertical spacing
- `mb-4` = 1rem (16px) - Standard vertical spacing
- `mb-6` = 1.5rem (24px) - Section spacing
- `mb-8` = 2rem (32px) - Large section spacing (standard)

### Border Radius

```css
--radius: 0.5rem;                                /* 8px - standard radius */
--radius-sm: calc(var(--radius) - 4px);          /* 4px - small radius */
--radius-md: calc(var(--radius) - 2px);          /* 6px - medium radius */
--radius-lg: var(--radius);                      /* 8px - large radius */

/* Usage */
.rounded-sm { border-radius: calc(var(--radius) - 4px); }
.rounded-md { border-radius: calc(var(--radius) - 2px); }
.rounded-lg { border-radius: var(--radius); }
.rounded-full { border-radius: 9999px; }
```

### Shadows

```css
.shadow-sm { box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05); }      /* Cards */
.shadow { box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1),
                      0 1px 2px -1px rgb(0 0 0 / 0.1); }       /* Elevated elements */
.shadow-lg { box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1),
                         0 4px 6px -4px rgb(0 0 0 / 0.1); }    /* Modals */
```

---

## Styling Architecture

### CRITICAL RULE: Mantine Components MUST Be Unstyled

**ALL Mantine components must use `unstyled` prop with Tailwind classes via `className` or `classNames`.**

❌ **WRONG:**
```tsx
<MantineButton color="blue" variant="filled">Click me</MantineButton>
```

✅ **CORRECT:**
```tsx
import { Button as MantineButton } from '@mantine/core';
import { cn } from '@/lib/utils/cn';

<MantineButton
  unstyled
  className="bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 rounded-md"
>
  Click me
</MantineButton>
```

### cn() Utility for Class Composition

**Location:** `app/lib/utils/cn.ts`

```typescript
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

**Usage:**
```tsx
// Merge prop className with base classes
<div className={cn('base-class another-class', className)} />

// Conditional classes
<div className={cn(
  'base-class',
  isActive && 'bg-primary',
  disabled && 'opacity-50 cursor-not-allowed'
)} />

// Variant classes
<button className={cn(
  'base-button-classes',
  variant === 'primary' && 'bg-primary text-primary-foreground',
  variant === 'secondary' && 'bg-secondary text-secondary-foreground'
)} />
```

### Color Usage Rules

**✅ ALWAYS use semantic color variables:**
```tsx
// Text colors
text-foreground          // Primary text
text-muted-foreground    // Secondary text
text-primary             // Primary brand text
text-destructive         // Error text
text-success             // Success text

// Background colors
bg-background            // Page background
bg-card                  // Card background
bg-primary               // Primary button
bg-secondary             // Secondary button
bg-muted                 // Disabled/subtle background
bg-destructive           // Destructive button
bg-accent                // Hover states

// Border colors
border-border            // Standard borders
border-input             // Input borders
border-primary           // Focused borders
```

**❌ NEVER use hardcoded Tailwind colors:**
```tsx
// These will break in dark mode!
bg-zinc-900
text-green-500
border-gray-200
hover:bg-blue-600
```

### Responsive Design Pattern (Mobile-First)

**Breakpoints:**
- Mobile: unprefixed (0-767px)
- Tablet: `md:` (768px-1023px)
- Desktop: `lg:` (1024px+)
- Large Desktop: `xl:`, `2xl:`

**Standard responsive patterns:**
```tsx
// Typography: Large on mobile, smaller on desktop
<p className="text-base md:text-sm">Body text</p>

// Layout: Stack on mobile, grid on desktop
<div className="flex flex-col md:flex-row gap-4">
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

// Text alignment: Center on mobile, left on desktop
<div className="text-center lg:text-left">

// Spacing: Smaller on mobile, larger on desktop
<div className="px-4 md:px-6 lg:px-8">

// Visibility: Show/hide based on breakpoint
<div className="hidden md:flex">       // Desktop only
<div className="flex md:hidden">       // Mobile only
```

---

## Component Library

All components are located in `app/shared/ui/` and exported from `app/shared/ui/index.ts`.

### Button Component

**File:** `app/shared/ui/button.tsx`

**Props:**
```typescript
interface ButtonProps extends React.ComponentPropsWithoutRef<typeof MantineButton> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}
```

**Variants:**
```tsx
// Primary button
<Button variant="default">Save Changes</Button>
// Renders: bg-primary text-primary-foreground hover:bg-primary/90

// Destructive button
<Button variant="destructive">Delete Item</Button>
// Renders: bg-destructive text-destructive-foreground hover:bg-destructive/90

// Outline button
<Button variant="outline">Cancel</Button>
// Renders: border border-input bg-background hover:bg-accent hover:text-accent-foreground

// Secondary button
<Button variant="secondary">View Details</Button>
// Renders: bg-secondary text-secondary-foreground hover:bg-secondary/80

// Ghost button (transparent)
<Button variant="ghost">Edit</Button>
// Renders: hover:bg-accent hover:text-accent-foreground

// Link button
<Button variant="link">Learn More</Button>
// Renders: text-primary underline-offset-4 hover:underline
```

**Sizes:**
```tsx
<Button size="sm">Small</Button>     // h-9 px-3 text-sm
<Button size="default">Default</Button> // h-10 px-4 py-2
<Button size="lg">Large</Button>     // h-11 px-8
<Button size="icon"><Icon /></Button> // h-10 w-10 (square)
```

**States:**
```tsx
<Button disabled>Disabled</Button>
<Button loading>Loading...</Button>
// Both render: disabled:pointer-events-none disabled:opacity-50
```

**Full Implementation:**
```tsx
<MantineButton
  unstyled
  className={cn(
    'inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium',
    'ring-offset-background transition-colors',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
    'disabled:pointer-events-none disabled:opacity-50',
    variantClasses[variant],
    sizeClasses[size],
    className
  )}
  {...props}
/>
```

### Input Component

**File:** `app/shared/ui/input.tsx`

**Props:**
```typescript
interface InputProps extends React.ComponentPropsWithoutRef<typeof MantineTextInput> {
  leftSection?: React.ReactNode;   // Icon/text on left
  rightSection?: React.ReactNode;  // Icon/text on right
  error?: string;                  // Error message
}
```

**Usage:**
```tsx
// Basic input
<Input placeholder="Enter item name" />

// With left icon
<Input
  leftSection={<SearchIcon className="h-4 w-4" />}
  placeholder="Search..."
/>

// With error
<Input
  error="This field is required"
  placeholder="Email"
/>

// Disabled state
<Input disabled placeholder="Cannot edit" />
```

**Full Implementation:**
```tsx
<MantineTextInput
  unstyled
  classNames={{
    wrapper: 'w-full',
    label: 'mb-2 block text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
    input: cn(
      'flex w-full rounded-md border border-input bg-background py-2',
      props.leftSection ? 'pl-10' : 'pl-3',
      props.rightSection ? 'pr-10' : 'pr-3',
      'text-base ring-offset-background',
      'file:border-0 file:bg-transparent file:text-sm file:font-medium',
      'placeholder:text-muted-foreground',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
      'disabled:cursor-not-allowed disabled:opacity-50',
      'md:text-sm',
      props.error && 'border-destructive'
    ),
    section: 'text-muted-foreground',
    error: 'mt-2 text-sm text-destructive',
  }}
  {...props}
/>
```

### Textarea Component

**File:** `app/shared/ui/textarea.tsx`

**Usage:**
```tsx
<Textarea
  placeholder="Enter description..."
  rows={4}
/>
```

**Implementation:**
```tsx
<MantineTextarea
  unstyled
  classNames={{
    input: cn(
      'flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2',
      'text-base ring-offset-background',
      'placeholder:text-muted-foreground',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
      'disabled:cursor-not-allowed disabled:opacity-50',
      'md:text-sm'
    )
  }}
  {...props}
/>
```

### Select Component

**File:** `app/shared/ui/select.tsx`

**Props:**
```typescript
interface SelectProps extends Omit<MantineSelectProps, 'data'> {
  data: { value: string; label: string }[];
}
```

**Usage:**
```tsx
<Select
  placeholder="Select priority"
  data={[
    { value: 'high', label: 'High Priority' },
    { value: 'medium', label: 'Medium Priority' },
    { value: 'low', label: 'Low Priority' },
  ]}
/>
```

**Implementation:**
```tsx
<MantineSelect
  unstyled
  classNames={{
    input: cn(
      'flex h-10 w-full items-center justify-between rounded-md border border-input',
      'bg-background px-3 py-2 text-sm ring-offset-background',
      'placeholder:text-muted-foreground',
      'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
      'disabled:cursor-not-allowed disabled:opacity-50'
    ),
    dropdown: 'rounded-md border bg-popover p-1 shadow-md',
    option: cn(
      'relative flex w-full cursor-default select-none items-center rounded-sm',
      'py-1.5 pl-8 pr-2 text-sm outline-none',
      'hover:bg-accent hover:text-accent-foreground',
      'data-[selected]:bg-accent data-[selected]:text-accent-foreground'
    ),
  }}
/>
```

### Checkbox Component

**File:** `app/shared/ui/checkbox.tsx`

**Usage:**
```tsx
<Checkbox label="I agree to terms" />
<Checkbox checked disabled label="Already completed" />
```

**Implementation:**
```tsx
<MantineCheckbox
  unstyled
  classNames={{
    root: 'flex items-center gap-2',
    input: cn(
      'peer h-4 w-4 shrink-0 rounded-sm border border-primary ring-offset-background',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
      'disabled:cursor-not-allowed disabled:opacity-50',
      'data-[checked]:bg-primary data-[checked]:text-primary-foreground'
    ),
    label: 'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
  }}
/>
```

### Card Component

**File:** `app/shared/ui/card.tsx`

**Subcomponents:**
- `Card` - Container
- `CardHeader` - Top section
- `CardTitle` - Title text
- `CardDescription` - Subtitle/description
- `CardContent` - Main content area
- `CardFooter` - Bottom section (actions)

**Usage:**
```tsx
<Card>
  <CardHeader>
    <CardTitle>Birthday Wishlist</CardTitle>
    <CardDescription>12 items • Updated 2 days ago</CardDescription>
  </CardHeader>
  <CardContent>
    <p>Your wishlist content goes here.</p>
  </CardContent>
  <CardFooter className="flex gap-2">
    <Button variant="outline">Cancel</Button>
    <Button>Save</Button>
  </CardFooter>
</Card>
```

**Implementation:**
```tsx
// Card
<MantineCard
  unstyled
  className={cn(
    'rounded-lg border bg-card text-card-foreground shadow-sm',
    className
  )}
/>

// CardHeader
<div className={cn('flex flex-col space-y-1.5 p-6', className)} />

// CardTitle
<h3 className={cn('text-xl font-semibold leading-none tracking-tight', className)} />

// CardDescription
<p className={cn('text-sm text-muted-foreground', className)} />

// CardContent
<div className={cn('p-6 pt-0', className)} />

// CardFooter
<div className={cn('flex items-center p-6 pt-0', className)} />
```

### Badge Component

**File:** `app/shared/ui/badge.tsx`

**Props:**
```typescript
interface BadgeProps {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'success';
}
```

**Usage:**
```tsx
<Badge variant="default">New</Badge>
<Badge variant="secondary">Draft</Badge>
<Badge variant="success">Active</Badge>
<Badge variant="destructive">Error</Badge>
<Badge variant="outline">Pending</Badge>
```

**Implementation:**
```tsx
<MantineBadge
  unstyled
  className={cn(
    'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
    'transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
    variantClasses[variant],
    className
  )}
/>
```

**Variant Classes:**
```tsx
const variantClasses = {
  default: 'border-transparent bg-primary text-primary-foreground hover:bg-primary/80',
  secondary: 'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',
  destructive: 'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80',
  outline: 'text-foreground',
  success: 'border-transparent bg-success text-success-foreground hover:bg-success/80',
};
```

### Modal Component

**File:** `app/shared/ui/modal.tsx`

**Subcomponents:**
- `Modal` - Container (uses Mantine Modal)
- `ModalHeader` - Top section
- `ModalTitle` - Title text
- `ModalDescription` - Subtitle/description
- `ModalFooter` - Bottom section (actions)

**Usage:**
```tsx
<Modal opened={isOpen} onClose={() => setIsOpen(false)}>
  <ModalHeader>
    <ModalTitle>Create New Wishlist</ModalTitle>
    <ModalDescription>
      Enter a name and select a type for your wishlist.
    </ModalDescription>
  </ModalHeader>

  <div className="space-y-4 py-4">
    <Input placeholder="Wishlist name" />
    <Select data={typeOptions} />
  </div>

  <ModalFooter>
    <Button variant="outline" onClick={() => setIsOpen(false)}>
      Cancel
    </Button>
    <Button onClick={handleCreate}>Create</Button>
  </ModalFooter>
</Modal>
```

**Implementation:**
```tsx
<MantineModal
  unstyled
  classNames={{
    overlay: 'fixed inset-0 z-50 bg-background/80 backdrop-blur-sm',
    content: cn(
      'fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%]',
      'gap-4 border bg-background p-6 shadow-lg duration-200',
      'data-[state=open]:animate-in data-[state=closed]:animate-out',
      'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
      'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
      'data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%]',
      'data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%]',
      'sm:rounded-lg'
    ),
    header: 'flex flex-col space-y-1.5 text-center sm:text-left',
    title: 'text-lg font-semibold leading-none tracking-tight',
    close: cn(
      'absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity',
      'hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
      'disabled:pointer-events-none'
    ),
  }}
/>

// ModalDescription
<p className={cn('text-sm text-muted-foreground', className)} />

// ModalFooter
<div className={cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2', className)} />
```

### Avatar Component

**File:** `app/shared/ui/avatar.tsx`

**Usage:**
```tsx
<Avatar src="/user.jpg" alt="User Name" />
<Avatar fallback="JD" />  // Shows initials when no image
```

**Implementation:**
```tsx
<MantineAvatar
  unstyled
  className={cn(
    'relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full',
    className
  )}
  classNames={{
    placeholder: 'flex h-full w-full items-center justify-center rounded-full bg-muted text-muted-foreground',
  }}
/>
```

### AvatarStack Component

**File:** `app/shared/ui/avatar-stack.tsx`

**Usage:**
```tsx
<AvatarStack
  avatars={[
    { src: '/user1.jpg', alt: 'User 1' },
    { src: '/user2.jpg', alt: 'User 2' },
    { fallback: 'JD' },
  ]}
  max={3}  // Show max 3, then "+2" badge
/>
```

### Empty State Component

**File:** `app/shared/ui/empty.tsx`

**Props:**
```typescript
interface EmptyProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: ButtonVariant;
  };
}
```

**Usage:**
```tsx
<Empty
  icon={Package}
  title="No items yet"
  description="Add your first item to start building your wishlist."
  action={{
    label: 'Add Item',
    onClick: () => setIsCreateOpen(true),
  }}
/>
```

**Implementation:**
```tsx
<div className="flex flex-col items-center justify-center py-12 text-center">
  {icon && <Icon className="mb-4 h-12 w-12 text-muted-foreground" />}
  <h3 className="mb-2 text-lg font-semibold">{title}</h3>
  {description && <p className="mb-4 text-sm text-muted-foreground">{description}</p>}
  {action && <Button variant={action.variant} onClick={action.onClick}>{action.label}</Button>}
</div>
```

### Skeleton Component

**File:** `app/shared/ui/skeleton.tsx`

**Usage:**
```tsx
<Skeleton className="h-6 w-[200px]" />      // Text skeleton
<Skeleton className="h-32 w-full" />        // Card skeleton
<Skeleton className="h-10 w-10 rounded-full" /> // Avatar skeleton
```

**Implementation:**
```tsx
<div className={cn('animate-pulse rounded-md bg-muted', className)} />
```

### Divider Component

**File:** `app/shared/ui/divider.tsx`

**Usage:**
```tsx
<Divider />
<Divider label="or" />
<Divider orientation="vertical" />
```

### Label Component

**File:** `app/shared/ui/label.tsx`

**Usage:**
```tsx
<Label htmlFor="email">Email Address</Label>
<Input id="email" />
```

---

## Layout Patterns

### Navigation Component

**File:** `app/shared/components/Navigation.tsx`

**Structure:**
```tsx
<nav className="sticky top-0 z-40 border-b bg-card shadow-sm">
  <div className="container mx-auto px-4">
    <div className="flex h-16 items-center justify-between">
      {/* Left: Logo + Desktop Nav */}
      <div className="flex items-center gap-8">
        <Link href="/dashboard" className="flex items-center gap-2">
          <GiftIcon className="h-6 w-6" />
          <span className="text-xl font-bold">Wishlist</span>
        </Link>

        {/* Desktop nav links */}
        <div className="hidden gap-6 md:flex">
          <NavLink href="/wishlists" active={pathname === '/wishlists'}>
            Wishlists
          </NavLink>
          <NavLink href="/groups">Groups</NavLink>
          <NavLink href="/events">Events</NavLink>
        </div>
      </div>

      {/* Right: User menu */}
      <div className="flex items-center gap-4">
        <ThemeToggle />
        <UserMenu user={user} />
      </div>
    </div>

    {/* Mobile nav (bottom tabs on small screens) */}
    <div className="flex gap-3 overflow-x-auto pb-3 md:hidden">
      <MobileNavLink href="/wishlists" active={pathname === '/wishlists'}>
        Wishlists
      </MobileNavLink>
      <MobileNavLink href="/groups">Groups</MobileNavLink>
      <MobileNavLink href="/events">Events</MobileNavLink>
    </div>
  </div>
</nav>
```

**NavLink Component:**
```tsx
<Link
  className={cn(
    'text-sm font-medium transition-colors hover:text-primary',
    active
      ? 'text-foreground font-semibold'
      : 'text-muted-foreground'
  )}
>
```

**MobileNavLink Component:**
```tsx
<Link
  className={cn(
    'whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium',
    active
      ? 'bg-primary text-primary-foreground'
      : 'text-muted-foreground hover:bg-accent'
  )}
>
```

### AppLayout Wrapper

**File:** `app/shared/components/AppLayout.tsx`

**Usage:**
```tsx
<AppLayout user={user}>
  {/* Page content */}
</AppLayout>
```

**Implementation:**
```tsx
<div className="min-h-screen bg-background">
  <Navigation user={user} />
  <main className="py-8">{children}</main>
</div>
```

### Page Layout Template

**Standard page structure:**
```tsx
<div className="container mx-auto max-w-4xl px-4">
  {/* Breadcrumbs (optional) */}
  <nav className="mb-4 flex gap-2 text-sm text-muted-foreground">
    <Link href="/dashboard">Dashboard</Link>
    <span>/</span>
    <span>Wishlists</span>
  </nav>

  {/* Page header */}
  <header className="mb-8">
    <div className="flex items-center justify-between">
      <div>
        <h1 className="mb-2 text-4xl font-bold">My Wishlists</h1>
        <p className="text-lg text-muted-foreground">
          Manage your wishlists and share them with others.
        </p>
      </div>
      <Button onClick={() => setIsCreateOpen(true)}>
        Create Wishlist
      </Button>
    </div>
  </header>

  {/* Content */}
  <div className="space-y-6">
    {/* Content sections */}
  </div>
</div>
```

### Grid Layouts

**Responsive card grid:**
```tsx
<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
  <Card>...</Card>
  <Card>...</Card>
  <Card>...</Card>
</div>
```

**Two-column layout:**
```tsx
<div className="grid gap-6 lg:grid-cols-2">
  <div>Left column</div>
  <div>Right column</div>
</div>
```

### Container Widths

```tsx
// Standard page container
<div className="container mx-auto max-w-4xl px-4">

// Wide container
<div className="container mx-auto max-w-6xl px-4">

// Full width with padding
<div className="px-4 md:px-6 lg:px-8">
```

---

## UI Patterns & Best Practices

### Form Patterns

**Standard form layout:**
```tsx
<form onSubmit={handleSubmit} className="space-y-4">
  <div>
    <Label htmlFor="name">Item Name</Label>
    <Input
      id="name"
      placeholder="Enter item name"
      value={name}
      onChange={(e) => setName(e.target.value)}
    />
  </div>

  <div>
    <Label htmlFor="description">Description</Label>
    <Textarea
      id="description"
      placeholder="Add details..."
      rows={4}
    />
  </div>

  <div className="flex gap-2 justify-end">
    <Button type="button" variant="outline" onClick={onCancel}>
      Cancel
    </Button>
    <Button type="submit">Save</Button>
  </div>
</form>
```

**Two-column form:**
```tsx
<div className="grid gap-4 md:grid-cols-2">
  <div>
    <Label>First Name</Label>
    <Input />
  </div>
  <div>
    <Label>Last Name</Label>
    <Input />
  </div>
</div>
```

### Image Upload with Drag-Drop

**Pattern used in item creation:**
```tsx
const [isDragging, setIsDragging] = useState(false);
const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);

<div
  className={cn(
    'relative flex h-32 w-full cursor-pointer items-center justify-center',
    'rounded-lg border-2 border-dashed transition-colors',
    isDragging
      ? 'border-primary bg-primary/10'
      : 'border-border hover:border-primary/50'
  )}
  onDragOver={(e) => {
    e.preventDefault();
    setIsDragging(true);
  }}
  onDragLeave={() => setIsDragging(false)}
  onDrop={(e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      handleImageUpload(file);
    }
  }}
  onClick={() => fileInputRef.current?.click()}
>
  <input
    ref={fileInputRef}
    type="file"
    accept="image/*"
    className="hidden"
    onChange={(e) => {
      const file = e.target.files?.[0];
      if (file) handleImageUpload(file);
    }}
  />

  {thumbnailUrl ? (
    <img
      src={thumbnailUrl}
      alt="Preview"
      className="h-full w-full object-cover rounded-lg"
    />
  ) : (
    <div className="flex flex-col items-center gap-2">
      <ImageIcon className="h-8 w-8 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">
        Drop image or click to upload
      </p>
    </div>
  )}
</div>
```

### URL Metadata Fetching

**Auto-populate form fields from product URLs:**
```tsx
const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);

<Input
  placeholder="https://example.com/product"
  value={url}
  onChange={(e) => setUrl(e.target.value)}
  onBlur={async () => {
    if (url && !name) {  // Only fetch if fields are empty
      setIsFetchingMetadata(true);
      const metadata = await fetchUrlMetadata(url);
      if (metadata) {
        setName(metadata.title);
        setPrice(metadata.price);
        setThumbnailUrl(metadata.image);
      }
      setIsFetchingMetadata(false);
    }
  }}
  rightSection={
    isFetchingMetadata && <RefreshCw className="h-4 w-4 animate-spin" />
  }
/>
```

### Loading States

**Skeleton loading:**
```tsx
{isLoading ? (
  <div className="space-y-4">
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-6 w-[200px]" />
    <Skeleton className="h-4 w-full" />
  </div>
) : (
  <Card>...</Card>
)}
```

**Button loading state:**
```tsx
<Button disabled={isSubmitting}>
  {isSubmitting && <RefreshCw className="mr-2 h-4 w-4 animate-spin" />}
  {isSubmitting ? 'Saving...' : 'Save Changes'}
</Button>
```

### Empty States

**List empty state:**
```tsx
{items.length === 0 ? (
  <Empty
    icon={Package}
    title="No items yet"
    description="Add your first item to get started."
    action={{
      label: 'Add Item',
      onClick: () => setIsCreateOpen(true),
    }}
  />
) : (
  <div className="grid gap-4">
    {items.map(item => <ItemCard key={item.id} item={item} />)}
  </div>
)}
```

### Error States

**Form field error:**
```tsx
<Input
  error={errors.email}
  placeholder="Email"
/>
```

**Inline error message:**
```tsx
{error && (
  <div className="rounded-lg border border-destructive bg-destructive/10 p-4">
    <p className="text-sm text-destructive">{error}</p>
  </div>
)}
```

### Success Feedback

**Toast notification (using @mantine/notifications):**
```tsx
import { notifications } from '@mantine/notifications';

notifications.show({
  title: 'Success',
  message: 'Wishlist created successfully!',
  color: 'green',
});

notifications.show({
  title: 'Error',
  message: 'Failed to create wishlist.',
  color: 'red',
});
```

### Drag-and-Drop (Items with Priorities)

**Uses @dnd-kit library:**
```tsx
import { DndContext, DragOverlay, closestCenter } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';

<DndContext
  sensors={sensors}
  collisionDetection={closestCenter}
  onDragStart={handleDragStart}
  onDragEnd={handleDragEnd}
>
  <div className="space-y-6">
    {/* High Priority Region */}
    <PriorityRegion title="High Priority" priority="HIGH">
      <SortableContext items={highPriorityItems} strategy={verticalListSortingStrategy}>
        {highPriorityItems.map(item => (
          <DraggableItemCard key={item.id} item={item} />
        ))}
      </SortableContext>
    </PriorityRegion>

    {/* Medium Priority Region */}
    {/* Low Priority Region */}
  </div>

  <DragOverlay>
    {activeItem && <ItemCard item={activeItem} isDragging />}
  </DragOverlay>
</DndContext>
```

**DraggableItemCard:**
```tsx
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
  id: item.id,
});

<div
  ref={setNodeRef}
  style={{ transform: CSS.Transform.toString(transform), transition }}
  className={cn(isDragging && 'opacity-50')}
  {...attributes}
  {...listeners}
>
  <Card>...</Card>
</div>
```

### Hover Cards (User Profiles, Item Previews)

**Uses Mantine HoverCard:**
```tsx
<MantineHoverCard unstyled classNames={{
  dropdown: 'rounded-lg border bg-popover p-4 shadow-lg',
}}>
  <MantineHoverCard.Target>
    <Avatar src={user.avatar} />
  </MantineHoverCard.Target>
  <MantineHoverCard.Dropdown>
    <div className="space-y-2">
      <p className="font-semibold">{user.name}</p>
      <p className="text-sm text-muted-foreground">{user.email}</p>
    </div>
  </MantineHoverCard.Dropdown>
</MantineHoverCard>
```

### Tooltips

**Simple tooltip:**
```tsx
<MantineTooltip
  unstyled
  classNames={{
    tooltip: 'rounded-md bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md',
  }}
  label="Delete item"
>
  <Button variant="ghost" size="icon">
    <Trash2 className="h-4 w-4" />
  </Button>
</MantineTooltip>
```

### Modals with Forms

**Create item modal:**
```tsx
<Modal opened={isOpen} onClose={() => setIsOpen(false)}>
  <ModalHeader>
    <ModalTitle>Add New Item</ModalTitle>
    <ModalDescription>
      Enter details for your wishlist item.
    </ModalDescription>
  </ModalHeader>

  <form onSubmit={handleSubmit} className="space-y-4 py-4">
    <div>
      <Label htmlFor="name">Item Name</Label>
      <Input id="name" placeholder="e.g., Wireless Headphones" />
    </div>

    <div className="grid gap-4 md:grid-cols-2">
      <div>
        <Label htmlFor="price">Price</Label>
        <Input id="price" type="number" placeholder="0.00" />
      </div>
      <div>
        <Label htmlFor="quantity">Quantity</Label>
        <Input id="quantity" type="number" placeholder="1" />
      </div>
    </div>

    <div>
      <Label htmlFor="url">Product URL</Label>
      <Input id="url" placeholder="https://..." />
    </div>

    <ModalFooter>
      <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
        Cancel
      </Button>
      <Button type="submit">Add Item</Button>
    </ModalFooter>
  </form>
</Modal>
```

---

## Icon Usage (lucide-react)

**Common icons:**
```tsx
import {
  Package,        // Empty states, items
  Gift,           // Wishlists, gifts
  Users,          // Groups
  Calendar,       // Events
  Bell,           // Notifications
  Settings,       // Settings
  Pencil,         // Edit actions
  Trash2,         // Delete actions
  Plus,           // Add/create
  X,              // Close/dismiss
  Check,          // Success/complete
  AlertCircle,    // Warnings
  Info,           // Info messages
  Search,         // Search inputs
  Filter,         // Filtering
  MoreVertical,   // Menu/actions
  ChevronDown,    // Dropdowns
  ChevronRight,   // Navigation
  ExternalLink,   // External links
  ImageIcon,      // Image upload
  Upload,         // File upload
  Download,       // Downloads
  RefreshCw,      // Loading/refresh
  Heart,          // Favorites/reactions
  ThumbsUp,       // Reactions
  MessageCircle,  // Comments
  Share2,         // Sharing
  Copy,           // Copy actions
  Eye,            // View/visibility
  EyeOff,         // Hidden/private
} from 'lucide-react';
```

**Icon sizing:**
```tsx
<Icon className="h-4 w-4" />   // Small (buttons, inputs)
<Icon className="h-5 w-5" />   // Medium (nav, badges)
<Icon className="h-6 w-6" />   // Large (headers)
<Icon className="h-12 w-12" /> // Extra large (empty states)
```

**Icon colors:**
```tsx
<Icon className="text-muted-foreground" />  // Subtle
<Icon className="text-foreground" />        // Normal
<Icon className="text-primary" />           // Primary
<Icon className="text-destructive" />       // Destructive
<Icon className="text-success" />           // Success
```

---

## Theme Toggle Component

**File:** `app/shared/components/ThemeToggle.tsx`

**Uses next-themes:**
```tsx
import { useTheme } from 'next-themes';
import { Sun, Moon, Monitor } from 'lucide-react';

const { theme, setTheme } = useTheme();

<div className="inline-flex rounded-lg border bg-muted/20 p-1">
  <button
    onClick={() => setTheme('light')}
    className={cn(
      'rounded-md p-2 transition-colors',
      theme === 'light'
        ? 'bg-background shadow-sm'
        : 'hover:bg-muted/50'
    )}
  >
    <Sun className="h-4 w-4" />
  </button>

  <button
    onClick={() => setTheme('dark')}
    className={cn(
      'rounded-md p-2 transition-colors',
      theme === 'dark'
        ? 'bg-background shadow-sm'
        : 'hover:bg-muted/50'
    )}
  >
    <Moon className="h-4 w-4" />
  </button>

  <button
    onClick={() => setTheme('system')}
    className={cn(
      'rounded-md p-2 transition-colors',
      theme === 'system'
        ? 'bg-background shadow-sm'
        : 'hover:bg-muted/50'
    )}
  >
    <Monitor className="h-4 w-4" />
  </button>
</div>
```

---

## Builder.io Integration Constraints

### CRITICAL RULES for Builder.io Components

1. **ALWAYS use Mantine components with `unstyled` prop**
   ```tsx
   ✅ <MantineButton unstyled className="...">
   ❌ <MantineButton color="blue" variant="filled">
   ```

2. **ALWAYS use semantic color variables**
   ```tsx
   ✅ bg-primary text-foreground border-input
   ❌ bg-blue-500 text-gray-900 border-gray-300
   ```

3. **ALWAYS use cn() utility for className composition**
   ```tsx
   ✅ className={cn('base-class', variant === 'primary' && 'bg-primary', className)}
   ❌ className={`base-class ${variant === 'primary' ? 'bg-primary' : ''} ${className}`}
   ```

4. **ALWAYS follow mobile-first responsive design**
   ```tsx
   ✅ className="text-base md:text-sm"
   ❌ className="text-sm lg:text-base"
   ```

5. **ALWAYS use TypeScript with strict typing**
   ```tsx
   ✅ interface ButtonProps extends React.ComponentPropsWithoutRef<typeof MantineButton> {
   ❌ const Button = (props: any) => {
   ```

6. **ALWAYS preserve focus states and accessibility**
   ```tsx
   ✅ focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
   ❌ focus:outline-none (without alternative focus indicator)
   ```

7. **ALWAYS handle disabled states**
   ```tsx
   ✅ disabled:pointer-events-none disabled:opacity-50
   ```

8. **ALWAYS use proper spacing scale (4px increments)**
   ```tsx
   ✅ gap-4 p-6 mb-8
   ❌ gap-5 p-7 mb-9
   ```

9. **ALWAYS validate on multiple viewports**
   - Mobile: 375x667
   - Tablet: 768x1024
   - Desktop: 1920x1080

10. **ALWAYS match existing animation patterns**
    ```tsx
    ✅ transition-colors hover:bg-primary/90
    ❌ transition-all duration-500 hover:scale-110
    ```

### Component Registration Template

When registering components in Builder.io, use this structure:

```typescript
{
  name: 'Button',
  inputs: [
    {
      name: 'variant',
      type: 'string',
      enum: ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'],
      defaultValue: 'default',
    },
    {
      name: 'size',
      type: 'string',
      enum: ['default', 'sm', 'lg', 'icon'],
      defaultValue: 'default',
    },
    {
      name: 'children',
      type: 'string',
      defaultValue: 'Click me',
    },
    {
      name: 'disabled',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  // Component implementation...
}
```

---

## Example Page Implementations

### Wishlists Index Page

```tsx
export default function WishlistsPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { data: wishlists, isLoading } = useWishlists();

  return (
    <div className="container mx-auto max-w-4xl px-4">
      <header className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="mb-2 text-4xl font-bold">My Wishlists</h1>
            <p className="text-lg text-muted-foreground">
              Create and manage your wishlists
            </p>
          </div>
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create Wishlist
          </Button>
        </div>
      </header>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : wishlists.length === 0 ? (
        <Empty
          icon={Gift}
          title="No wishlists yet"
          description="Create your first wishlist to get started."
          action={{
            label: 'Create Wishlist',
            onClick: () => setIsCreateOpen(true),
          }}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {wishlists.map((wishlist) => (
            <WishlistCard key={wishlist.id} wishlist={wishlist} />
          ))}
        </div>
      )}

      <CreateWishlistModal
        opened={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />
    </div>
  );
}
```

### Wishlist Card Component

```tsx
interface WishlistCardProps {
  wishlist: {
    id: string;
    name: string;
    type: string;
    itemCount: number;
    groupName?: string;
  };
}

export function WishlistCard({ wishlist }: WishlistCardProps) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle>{wishlist.name}</CardTitle>
            <CardDescription className="mt-2">
              {wishlist.itemCount} {wishlist.itemCount === 1 ? 'item' : 'items'}
            </CardDescription>
          </div>
          <Badge variant="secondary">{wishlist.type}</Badge>
        </div>
      </CardHeader>

      <CardContent>
        {wishlist.groupName && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="h-4 w-4" />
            <span>{wishlist.groupName}</span>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex gap-2">
        <Button variant="outline" className="flex-1" asChild>
          <Link href={`/wishlists/${wishlist.id}`}>View</Link>
        </Button>
        <Button variant="ghost" size="icon">
          <MoreVertical className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
```

---

## Summary for Builder.io

**Adams Family Wishlist** uses a modern, professional design system built on:

- **Zinc color palette** with OKLCH for smooth dark mode
- **Tailwind CSS v4** for utility-first styling
- **Mantine v8** components in unstyled mode (critical!)
- **Mobile-first responsive design** (375px → 768px → 1024px+)
- **Semantic color variables** for theme consistency
- **TypeScript strict mode** for type safety
- **Accessible components** with proper focus states

When generating components for this project, Builder.io must:
1. Always use Mantine components with `unstyled` prop
2. Style exclusively with Tailwind classes via `className`
3. Use semantic color variables (`bg-primary`, not `bg-blue-500`)
4. Apply the `cn()` utility for class merging
5. Follow mobile-first responsive patterns
6. Include proper accessibility attributes
7. Match the existing component API (variants, sizes, states)
8. Use lucide-react icons
9. Maintain consistent spacing (4px increments)
10. Support both light and dark themes

This guide provides all the patterns, components, and constraints needed for Builder.io to generate perfectly aligned UI components for the Adams Family Wishlist application.
