# Styling Guide

This document establishes the design standards and conventions for the Adams Family Wishlist project to ensure consistency across the codebase.

## Table of Contents

1. [Color System](#color-system)
2. [Spacing Scale](#spacing-scale)
3. [Border Radius](#border-radius)
4. [Border Colors & Opacity](#border-colors--opacity)
5. [Shadows](#shadows)
6. [Typography](#typography)
7. [Transitions & Animations](#transitions--animations)
8. [Component Guidelines](#component-guidelines)

---

## Color System

### ✅ Use daisyUI Semantic Colors

**ALWAYS use daisyUI semantic color classes** to ensure theme compatibility and consistency.

#### Base Colors (Backgrounds & Surfaces)
```tsx
bg-base-100       // Main background color
bg-base-200       // Elevated surface color
bg-base-300       // Even more elevated surface
text-base-content // Text on base colors
text-base-content/60 // Muted text (60% opacity)
text-base-content/40 // Very muted text (40% opacity)
border-base-300   // Border color
```

#### Brand Colors
```tsx
// Primary
bg-primary / text-primary / border-primary
text-primary-content  // Text on primary backgrounds

// Secondary
bg-secondary / text-secondary / border-secondary
text-secondary-content  // Text on secondary backgrounds

// Accent
bg-accent / text-accent / border-accent
text-accent-content  // Text on accent backgrounds
```

#### Semantic Colors
```tsx
// Info
bg-info / text-info
text-info-content

// Success
bg-success / text-success
text-success-content

// Warning
bg-warning / text-warning
text-warning-content

// Error
bg-error / text-error
text-error-content

// Neutral
bg-neutral / text-neutral
text-neutral-content
```

### ❌ NEVER Use ShadCN/UI Colors

Do **NOT** use these classes (they don't exist in daisyUI):
- ❌ `text-foreground` → Use `text-base-content`
- ❌ `text-muted-foreground` → Use `text-base-content/60`
- ❌ `bg-background` → Use `bg-base-100`
- ❌ `bg-muted` → Use `bg-base-200`
- ❌ `bg-card` → Use `bg-base-200`
- ❌ `border-border` → Use `border-base-300`
- ❌ `text-destructive` → Use `text-error`

### Hard-coded Colors

**Avoid hard-coded Tailwind colors** like `bg-blue-500` or `text-gray-800` unless:
- You're creating a specific overlay (e.g., `bg-black/60 text-white`)
- The color must remain constant across all themes

**Exception:** White text on black overlays is acceptable:
```tsx
// Acceptable for overlay UI
className="bg-black/60 text-white"
```

---

## Spacing Scale

Use a consistent spacing scale for gaps, padding, and margins.

### Recommended Scale

| Size | Class | Value | Usage |
|------|-------|-------|-------|
| **Micro** | `gap-2` / `p-2` / `m-2` | 0.5rem | Very tight spacing, compact layouts |
| **Small** | `gap-3` / `p-3` / `m-3` | 0.75rem | Small component spacing |
| **Medium** | `gap-4` / `p-4` / `m-4` | 1rem | Standard spacing (default) |
| **Large** | `gap-6` / `p-6` / `m-6` | 1.5rem | Section spacing |
| **X-Large** | `gap-8` / `p-8` / `m-8` | 2rem | Major section spacing |
| **XX-Large** | `gap-12` / `p-12` / `m-12` | 3rem | Page-level spacing |

### Examples

```tsx
// Card padding - use consistent values
<Card className="p-4">      // Small card
<Card className="p-6">      // Standard card (recommended)
<Card className="p-8">      // Large card

// Gap spacing between items
<div className="flex gap-3"> // Small gap
<div className="flex gap-4"> // Standard gap (recommended)
<div className="flex gap-6"> // Large gap
```

### ❌ Avoid Inconsistent Values

Don't use: `gap-1.5`, `gap-5`, `gap-7`, `gap-10`, `py-5`
These break the scale and make spacing unpredictable.

---

## Border Radius

Use `rounded-lg` as the **standard** border radius across the application.

### Recommended System

| Size | Class | Value | Usage |
|------|-------|-------|-------|
| **Standard** | `rounded-lg` | 0.5rem | Cards, inputs, buttons, containers, popovers |
| **Large** | `rounded-xl` | 0.75rem | Modals, large hero sections, overlays |
| **Circle** | `rounded-full` | 9999px | Avatars, circular buttons only |
| **daisyUI** | `rounded-box` | Variable | Dropdown menus (uses daisyUI variable) |

### Examples

```tsx
// Standard elements (most common)
<Card className="rounded-lg">...</Card>
<Input className="rounded-lg" />
<Button className="rounded-lg">...</Button>
<Popover className="rounded-lg">...</Popover>

// Large containers
<Modal className="rounded-xl">...</Modal>
<Dialog className="rounded-xl">...</Dialog>

// Circular elements only
<Avatar className="rounded-full" />
<Button className="btn-circle rounded-full">...</Button>

// Dropdown menus
<ul className="dropdown-content menu rounded-box">...</ul>
```

### ❌ Avoid

Don't use: `rounded-sm`, `rounded-md`, `rounded-2xl`, `rounded-3xl` unless there's a specific design reason.

**Note:** `rounded-md` was previously used inconsistently and has been standardized to `rounded-lg`.

---

## Border Colors & Opacity

Use consistent border colors and opacity levels for visual hierarchy.

### Standard Border Colors

| Color | Class | Usage |
|-------|-------|-------|
| **Neutral** | `border-base-300` | Default borders, inputs, cards |
| **Primary** | `border-primary` or `border-primary/30` | Primary-themed elements |
| **Accent** | `border-accent` or `border-accent/30` | Accent-themed, highlighted sections |
| **Info** | `border-info/30` | Informational elements |
| **Warning** | `border-warning/30` | Warning/attention elements |
| **Error** | `border-error/30` | Error states |

### Opacity Standards

Use **`/30`** as the standard opacity for colored borders:

```tsx
// ✅ Correct - Standard /30 opacity for subtle colored borders
<Card className="border border-accent/30">...</Card>
<div className="border-2 border-primary/30">...</div>

// ✅ Correct - Full opacity for emphasis
<Card className="border-2 border-accent group-hover:border-accent">...</Card>

// ✅ Correct - No opacity for neutral borders
<div className="border border-base-300">...</div>

// ❌ Avoid - Inconsistent opacity values
<div className="border border-accent/20">...</div>
<div className="border border-accent/40">...</div>
<div className="border border-accent/50">...</div>
```

### Hover Border States

Use `/30` for hover states on colored borders:

```tsx
// Standard hover pattern
<div className="border border-base-300 hover:border-accent/30 transition-colors">
```

---

## Shadows

Use shadows consistently to create depth hierarchy.

### Shadow System

| Shadow | Class | Usage |
|--------|-------|-------|
| **Subtle** | `shadow-sm` | Cards at rest, list items |
| **Medium** | `shadow-md` | Cards on hover, elevated elements |
| **Large** | `shadow-lg` | Modals, dropdowns, popovers |
| **Extra Large** | `shadow-xl` | Fixed navigation, sticky headers |

### Examples

```tsx
// Card shadows
<Card className="shadow-sm hover:shadow-md transition-shadow">

// Modal shadows
<Modal className="shadow-lg">

// Navigation shadows
<Navigation className="shadow-xl">
```

### Transition Shadows

Always transition shadows smoothly:
```tsx
className="shadow-sm hover:shadow-md transition-shadow duration-300"
```

---

## Typography

Use a consistent typography scale with semantic font weights.

### Text Size Scale

| Element | Class | Usage |
|---------|-------|-------|
| **H1** | `text-3xl` or `text-4xl` | Page headings |
| **H2** | `text-2xl` | Section headings |
| **H3** | `text-xl` | Card titles, subsection headings |
| **H4** | `text-lg` | Small headings, emphasized text |
| **Body** | `text-base` | Default body text |
| **Small** | `text-sm` | Labels, captions |
| **Micro** | `text-xs` | Fine print, timestamps |

### Font Weights

| Weight | Class | Usage |
|--------|-------|-------|
| **Black** | `font-black` | Major headings with `font-heading` |
| **Bold** | `font-bold` | Headings, emphasis |
| **Semibold** | `font-semibold` | Buttons, labels, minor headings |
| **Medium** | `font-medium` | Slightly emphasized text |
| **Normal** | `font-normal` | Body text |

### Font Family

Use `font-heading` class for all titles and headings:

```tsx
// ✅ Correct - headings with font-heading
<h1 className="text-3xl font-black font-heading">Title</h1>
<h2 className="text-2xl font-bold font-heading">Section</h2>
<h3 className="text-xl font-bold font-heading">Card Title</h3>

// ❌ Wrong - missing font-heading
<h1 className="text-3xl font-black">Title</h1>
```

### Examples

```tsx
// Page heading
<h1 className="text-4xl font-black font-heading text-base-content">
  Dashboard
</h1>

// Section heading
<h2 className="text-2xl font-bold font-heading text-base-content">
  Recent Activity
</h2>

// Card title
<h3 className="text-xl font-semibold font-heading text-base-content">
  Wishlist Name
</h3>

// Body text
<p className="text-base text-base-content/80">
  Description text goes here.
</p>

// Small text
<span className="text-sm text-base-content/60">
  Posted 2 hours ago
</span>
```

---

## Transitions & Animations

Use consistent transition durations for smooth, predictable animations.

### Timing Standards

| Speed | Class | Duration | Usage |
|-------|-------|----------|-------|
| **Micro** | `duration-150` | 150ms | Button hover, micro interactions |
| **Small** | `duration-200` | 200ms | Badge, icon, small element changes |
| **Standard** | `duration-300` | 300ms | Card hover, fade effects, most transitions |
| **Large** | `duration-500` | 500ms | Modal open/close, slide animations |

### Transition Properties

```tsx
// Color transitions
className="transition-colors duration-150"

// Shadow transitions
className="transition-shadow duration-300"

// All properties (use sparingly)
className="transition-all duration-300"

// Transform transitions
className="transition-transform duration-200"

// Multiple properties
className="transition-[colors,shadow] duration-300"
```

### Examples

```tsx
// Button hover (micro)
<Button className="bg-primary hover:bg-primary/90 transition-colors duration-150">

// Card hover (standard)
<Card className="shadow-sm hover:shadow-md transition-shadow duration-300">

// Badge change (small)
<Badge className="bg-primary transition-colors duration-200">

// Modal animation (large)
<Modal className="transition-opacity duration-500">
```

---

## Component Guidelines

### Buttons

Use the `Button` component with its built-in variants. Avoid overriding with custom classes.

```tsx
// ✅ Preferred - Use Button component variants and sizes
<Button variant="default" size="lg">Primary Action</Button>
<Button variant="secondary" size="lg">Secondary Action</Button>
<Button variant="outline" size="lg">Outline</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="destructive">Delete</Button>

// ✅ Acceptable - Adding daisyUI color classes for colors not in variants
<Button variant="outline" className="btn-accent">Accent Outline</Button>
<Button variant="outline" className="btn-info">Info Outline</Button>

// ❌ Avoid - Custom bg/text/padding overrides
<Button className="bg-gradient-to-r from-primary to-primary/70 px-8 py-5">
  Don't override like this
</Button>

// ❌ Avoid - Hard-coded colors
<Button className="bg-blue-500 text-white hover:bg-blue-600">
  Don't do this
</Button>
```

### Button Sizing

Always specify button size explicitly for consistency:

```tsx
// Standard sizes
<Button size="sm">Small</Button>
<Button size="default">Medium (default)</Button>
<Button size="lg">Large</Button>
<Button size="icon">Icon Only</Button>
```

### Cards

Standard card styling:

```tsx
<Card className="shadow-sm hover:shadow-md transition-shadow duration-300 rounded-lg bg-base-200">
  <CardContent className="p-6">
    {/* Content */}
  </CardContent>
</Card>
```

### Tabs

Use daisyUI tabs component:

```tsx
<div role="tablist" className="tabs tabs-border">
  <button role="tab" className="tab tab-active">
    Tab 1
  </button>
  <button role="tab" className="tab">
    Tab 2
  </button>
</div>
```

### Forms

Use daisyUI form classes consistently:

```tsx
// Input
<input type="text" className="input input-primary" />

// Select
<select className="select select-primary">
  <option>Option 1</option>
</select>

// Textarea
<textarea className="textarea textarea-primary" />

// Checkbox
<input type="checkbox" className="checkbox checkbox-primary" />
```

---

## Responsive Design

### Breakpoint Usage

Use consistent breakpoints for responsive layouts:

| Breakpoint | Min Width | Usage |
|------------|-----------|-------|
| **Default** | < 640px | Mobile-first, no prefix |
| **sm:** | ≥ 640px | Tablet, basic layout changes |
| **md:** | ≥ 768px | Desktop, multi-column layouts |
| **lg:** | ≥ 1024px | Large screens, enhanced features |

### Examples

```tsx
// Mobile-first approach
<div className="flex flex-col sm:flex-row gap-4">
  {/* Vertical on mobile, horizontal on tablet+ */}
</div>

// Responsive text sizes
<h1 className="text-2xl md:text-3xl lg:text-4xl">
  Responsive Heading
</h1>

// Responsive padding
<Card className="p-4 md:p-6 lg:p-8">
  {/* More padding on larger screens */}
</Card>
```

---

## Best Practices Summary

### ✅ Do

- Use daisyUI semantic colors for theme compatibility
- Follow the established spacing scale
- Use `font-heading` for all headings
- Apply consistent border radius
- Use transition classes for smooth animations
- Prefer daisyUI component variants
- Write mobile-first responsive code

### ❌ Don't

- Use ShadCN/UI color classes (`border-border`, `text-foreground`, etc.)
- Use hard-coded Tailwind colors unless absolutely necessary
- Mix spacing values outside the recommended scale
- Use inconsistent border radius values
- Create custom buttons when daisyUI variants exist
- Skip transitions on interactive elements
- Use `text-white` instead of semantic content colors (except overlays)

---

## Intentional Exceptions

Some custom styling is **intentionally preserved** for brand personality:

1. **3D button effects** - Unique brand signature (see `globals.css`)
2. **Black overlay text** - High contrast overlays use `bg-black/60 text-white`
3. **Custom animations** - Special effects that enhance UX

Document any new exceptions in [VIOLATIONS.md](/VIOLATIONS.md).

---

## Questions?

If you're unsure about a styling decision:
1. Check this guide first
2. Look for similar patterns in the codebase
3. Default to daisyUI components and semantic colors
4. Document exceptions in VIOLATIONS.md

This guide is a living document and should be updated as design patterns evolve.
