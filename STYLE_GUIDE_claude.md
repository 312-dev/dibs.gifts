# UI Style Guide & Consistency Audit

**Project:** Adams Family Wishlist  
**Date:** November 18, 2025  
**Purpose:** Comprehensive audit of typography, components, colors, animations, and design tokens

---

## Executive Summary

This audit examined the entire UI system including:
- Global CSS and Tailwind configuration
- 32+ shared UI components
- Page-level implementations
- Email templates
- Component styling patterns

### Overall Assessment

**Strengths:**
- ✅ Excellent foundation with CSS custom properties
- ✅ Consistent use of Mantine UI library as base
- ✅ Well-defined color system with oklch values
- ✅ Proper dark mode support
- ✅ Good component abstraction layer

**Issues Found:**
- ⚠️ **CRITICAL**: Email templates use different font stack (system fonts vs. Poppins/Nunito)
- ⚠️ Inconsistent text sizing across components (mix of text-xs through text-5xl)
- ⚠️ Mixed border radius usage (rounded-md, rounded-lg, rounded-full, rounded-2xl)
- ⚠️ Inconsistent padding/margin scales
- ⚠️ Shadow inconsistencies (shadow-sm, shadow-md, shadow-lg, shadow-xl, shadow-2xl)
- ⚠️ Animation duration variations (150ms, 200ms, 300ms, 500ms, 700ms)
- ⚠️ Button text sometimes uses font-semibold, sometimes font-bold, sometimes font-medium

---

## 1. Typography System

### Font Families

#### ✅ CORRECT Implementation
```typescript
// layout.tsx - Properly configured
const nunito = Nunito({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-nunito',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['700', '800', '900'],
  variable: '--font-poppins',
});
```

```css
/* globals.css */
body {
  font-family: var(--font-nunito), sans-serif;
}

h1, h2, h3, h4, h5, h6, .font-heading {
  font-family: var(--font-poppins), sans-serif;
}
```

#### ❌ ISSUE: Email Templates
**File:** `app/lib/email/smtp.ts` (line 58)
```typescript
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
```
**Problem:** Uses system font stack instead of Nunito/Poppins
**Impact:** Emails have inconsistent branding

### Font Sizes - Found Variations

#### Text Sizes in Use
- `text-xs` (0.75rem / 12px) - Labels, metadata, helper text
- `text-sm` (0.875rem / 14px) - Body text, descriptions, secondary content
- `text-base` (1rem / 16px) - Standard text
- `text-lg` (1.125rem / 18px) - Section descriptions, emphasized text
- `text-xl` (1.25rem / 20px) - Card titles, modal titles
- `text-2xl` (1.5rem / 24px) - Page titles, major headings
- `text-3xl` (1.875rem / 30px) - Hero headings, emphasis
- `text-5xl` (3rem / 48px) - Large dates, special displays

**Note:** Base body font size is set to 1.25rem (20px) in globals.css, which is larger than typical.

#### Font Weights in Use
- `font-medium` (500) - Subtle emphasis
- `font-semibold` (600) - Standard emphasis, buttons
- `font-bold` (700) - Strong emphasis, labels, headings
- `font-black` (900) - Logo, special emphasis

#### ⚠️ Inconsistency: Button Font Weight
- Button component uses `font-semibold` (line 78)
- Badge component uses `font-bold` (line 47)
- Label component uses `font-bold` (line 12)
- Navigation links use `font-bold` (line 53)

### Typography Recommendations

**Establish Clear Hierarchy:**

| Element | Font | Size | Weight | Line Height | Usage |
|---------|------|------|--------|-------------|-------|
| **H1 / Page Title** | Poppins | text-3xl (30px) | 700 | 1.3 | Main page headers |
| **H2 / Section** | Poppins | text-2xl (24px) | 700 | 1.3 | Major sections |
| **H3 / Card Title** | Poppins | text-xl (20px) | 700 | 1.3 | Card headers, modal titles |
| **H4 / Subsection** | Poppins | text-lg (18px) | 700 | 1.3 | Subsection headers |
| **Body Large** | Nunito | text-lg (18px) | 400 | 1.6 | Descriptions, emphasized body |
| **Body** | Nunito | text-base (16px) | 400 | 1.6 | Standard text (not 20px) |
| **Body Small** | Nunito | text-sm (14px) | 400 | 1.6 | Secondary text, metadata |
| **Caption** | Nunito | text-xs (12px) | 500 | 1.4 | Labels, helper text |
| **Button** | Poppins | text-sm (14px) | 600 | 1.3 | All buttons |
| **Label** | Nunito | text-sm (14px) | 700 | 1.3 | Form labels |
| **Badge** | Nunito | text-xs (12px) | 700 | 1 | Status indicators |

---

## 2. Colors & Theming

### ✅ Color System - Well Implemented

The project uses a modern oklch color system with excellent semantic naming:

**Primary Colors:**
- `--primary` - Main brand color (coral in light, hot pink in dark)
- `--secondary` - Secondary actions (purple/blue)
- `--accent` - Highlights (blue/cyan)
- `--destructive` - Errors, dangerous actions
- `--success` - Success states
- `--warning` - Warning states
- `--info` - Informational states

**Surface Colors:**
- `--background` - Main background
- `--card` - Card surfaces
- `--popover` - Dropdown/popover surfaces
- `--muted` - Disabled/subtle backgrounds
- `--border` / `--input` - Borders and inputs

### Color Usage - Consistent ✅

All components properly use CSS custom properties:
```tsx
className="bg-primary text-primary-foreground"
className="bg-card text-card-foreground"
className="border-border"
```

No issues found with color usage.

---

## 3. Spacing System

### ⚠️ Padding & Margin Inconsistencies

#### Padding Variations Found
- `p-0` through `p-24`
- `px-2`, `px-3`, `px-4`, `px-6`, `px-8`
- `py-1`, `py-2`, `py-3`, `py-4`, `py-5`
- Mix of compound (`p-4`) and directional (`px-4 py-2`)

#### Common Patterns
- **Buttons:** `px-4 py-2` or `px-8 py-5` (large)
- **Cards:** `p-4`, `p-6`, `p-8`
- **Modals:** `p-8` or `padding="lg"` (Mantine)
- **Inputs:** Mantine handles internally
- **Small badges:** `px-3 py-1`

#### Gap Variations
- `gap-1`, `gap-1.5`, `gap-2`, `gap-3`, `gap-4`, `gap-6`

### Spacing Recommendations

**Standard Spacing Scale:**

| Token | Value | Usage |
|-------|-------|-------|
| **space-xs** | 0.25rem (4px) | Tight spacing, icon gaps |
| **space-sm** | 0.5rem (8px) | Related elements |
| **space-md** | 1rem (16px) | Standard spacing |
| **space-lg** | 1.5rem (24px) | Section spacing |
| **space-xl** | 2rem (32px) | Major sections |
| **space-2xl** | 3rem (48px) | Page sections |

**Component Spacing:**
- **Button padding:** `px-4 py-2` (default), `px-6 py-3` (large)
- **Card padding:** `p-6` (always)
- **Modal padding:** `p-6` or `p-8` for hero modals
- **Stack gap:** `gap-4` for vertical, `gap-3` for horizontal
- **Grid gap:** `gap-4` or `gap-6`

---

## 4. Border Radius

### ⚠️ Inconsistent Border Radius Usage

#### Current Values in Tailwind Config
```javascript
borderRadius: {
  lg: 'var(--radius)',      // 1rem (16px)
  md: 'calc(var(--radius) - 2px)',  // 14px
  sm: 'calc(var(--radius) - 4px)',  // 12px
}
```

#### Variations Found in Code
- `rounded-none`
- `rounded-sm`, `rounded-md`, `rounded-lg` (design tokens)
- `rounded-xl`, `rounded-2xl`, `rounded-3xl` (Tailwind defaults)
- `rounded-full` (circles)

#### Usage Patterns
- **Buttons:** `rounded-md` (Mantine default)
- **Cards:** `radius="md"` (Mantine) → `rounded-md`
- **Inputs:** `rounded-md`
- **Modals:** `radius="md"`
- **Badges:** `rounded-full` (some) or default radius
- **Avatars:** `rounded-full`
- **Event cards:** `rounded-2xl` (EventCard.tsx line 76)
- **Banner containers:** `rounded-lg`

### Border Radius Recommendations

**Standardized Scale:**

| Component | Radius | CSS Class |
|-----------|--------|-----------|
| **Buttons** | 12px | `rounded-md` |
| **Cards** | 16px | `rounded-lg` |
| **Inputs** | 12px | `rounded-md` |
| **Modals** | 16px | `rounded-lg` |
| **Badges** | 12px | `rounded-md` |
| **Tooltips** | 8px | `rounded-sm` |
| **Avatars** | Full | `rounded-full` |
| **Images** | 12px | `rounded-md` |
| **Containers** | 16px | `rounded-lg` |

**Remove:** `rounded-xl`, `rounded-2xl`, `rounded-3xl` - replace with `rounded-lg`

---

## 5. Shadows & Elevation

### ⚠️ Shadow Inconsistencies

#### Shadow Values Found
- `shadow-none`
- `shadow-sm`
- `shadow-md`
- `shadow-lg`
- `shadow-xl`
- `shadow-2xl`
- Custom: `shadow-[0_4px_0_0_oklch(var(--primary))]` (3D button effect)

#### Current Usage
- **Cards:** `hover:shadow-md` or `hover:shadow-lg`
- **Buttons:** 3D shadow effect (custom)
- **Modals:** `shadow-lg`
- **Avatars:** `shadow-sm`, `shadow-xl`, `shadow-2xl` (inconsistent!)
- **Navigation:** `shadow-sm`
- **Floating indicators:** `shadow-lg`

#### globals.css Shadow Rules
```css
.mantine-Card-root {
  box-shadow: none !important;
}

nav {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08) !important;
}
```

### Shadow Recommendations

**Elevation System:**

| Level | Token | Tailwind | Usage |
|-------|-------|----------|-------|
| **0** | None | `shadow-none` | Flush elements |
| **1** | Subtle | `shadow-sm` | Cards, slight lift |
| **2** | Default | `shadow-md` | Hover states, dropdowns |
| **3** | Raised | `shadow-lg` | Modals, popovers |
| **4** | Floating | `shadow-xl` | Sticky elements, key focus |

**Remove:** `shadow-2xl` except for hero images  
**Standardize:** Avatar shadows to `shadow-xl`

---

## 6. Animations & Transitions

### ⚠️ Inconsistent Durations

#### Durations Found
- `duration-150` (buttons)
- `duration-200` (cards, general transitions)
- `duration-300` (floating indicator, some hovers)
- `duration-500` (spend-o-meter bar)
- `duration-700` (spend-o-meter needle)

#### Transition Properties
- `transition-all` (most common)
- `transition-colors`
- `transition-opacity`
- `transition-shadow`
- `transition-transform`

#### Easing Functions
- `ease-out` (standard)
- No explicit easing on many transitions

### Defined Animations (Tailwind Config)
```javascript
animation: {
  'accordion-down': 'accordion-down 0.2s ease-out',
  'accordion-up': 'accordion-up 0.2s ease-out',
  'fade-in': 'fade-in 0.2s ease-out',
  'zoom-in': 'zoom-in 0.2s ease-out',
  'slide-in-from-top': 'slide-in-from-top 0.2s ease-out',
}
```

### Animation Recommendations

**Standard Durations:**

| Speed | Duration | Usage |
|-------|----------|-------|
| **Fast** | 150ms | Button states, quick feedback |
| **Default** | 200ms | Hover effects, color changes |
| **Moderate** | 300ms | Layout shifts, reveals |
| **Slow** | 500ms | Large movements, emphasis |

**Transition Properties:**
- Use specific properties (`transition-colors`, `transition-transform`) instead of `transition-all` when possible
- Always specify duration: `duration-200`
- Use `ease-out` for UI feedback: `transition-colors duration-200 ease-out`

**Standard Classes:**
```css
.transition-standard {
  transition: all 200ms ease-out;
}

.transition-fast {
  transition: all 150ms ease-out;
}

.transition-slow {
  transition: all 300ms ease-out;
}
```

---

## 7. Component-Specific Issues

### Buttons

#### Current State
```tsx
// Button.tsx line 78
className="font-semibold tracking-wide transition-all duration-150"
```

**Issues:**
- Font weight inconsistent with labels (which use `font-bold`)
- Mantine Button inherits size internally
- 3D shadow effect only on default variant

**Recommendations:**
- Standardize to `font-semibold` for all buttons
- Keep tracking-wide for emphasis
- Consider applying 3D effect to all filled buttons

### Cards

#### Current State
```tsx
// Card.tsx
'bg-card text-card-foreground border-border transition-all duration-200'
'hover:-translate-y-0.5 hover:shadow-md'
```

**Good:** Consistent hover effect  
**Issue:** Mix of `hover:shadow-md` and `hover:shadow-lg` across implementations

**Recommendation:**
- Standard cards: `hover:shadow-md`
- Clickable/interactive cards: `hover:shadow-lg`

### Inputs

#### Current State (Input.tsx, Textarea.tsx, Select.tsx)
```tsx
classNames={{
  input: cn(
    'border-input bg-background font-sans',
    'placeholder:text-muted-foreground',
    'focus:ring-2 focus:ring-ring focus:ring-offset-2'
  ),
}}
```

**✅ Good:** Consistent focus states across all inputs

### Modals

#### Current State
```tsx
// Modal.tsx
padding="lg"
radius="md"
classNames={{
  content: cn('bg-background border shadow-lg', className),
  title: cn('text-lg font-semibold leading-none tracking-tight'),
}}
```

**Issue:** Title uses `text-lg`, but some modal titles in code use `text-xl` or `text-2xl`

**Recommendation:** 
- Standard modals: `text-lg` title
- Hero/important modals: `text-2xl` title (override)

### Badges

#### Current State
```tsx
// Badge.tsx
className="font-bold uppercase tracking-wider border"
```

**Issues:**
- Uses `font-bold` vs buttons using `font-semibold`
- Always uppercase (good for consistency)
- Border always present

**Recommendation:** Keep as-is, badges should be distinct

### Labels

#### Current State
```tsx
// Label.tsx
className="text-sm leading-none font-bold text-foreground"
```

**✅ Good:** Consistent, clear visual hierarchy

---

## 8. Layout & Container Patterns

### Container Padding
- Page containers: `p-8` or `px-4` on mobile
- Content max-width: `max-w-7xl` (dashboard), `max-w-md` (auth), various

### Grid Patterns
```tsx
// Common pattern
className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
```

**✅ Consistent grid gap usage**

### Stack/Flex Patterns
```tsx
// Vertical
className="flex flex-col gap-4"

// Horizontal
className="flex items-center gap-2"
```

**✅ Good use of gap utilities**

---

## 9. Standardized Style Guide

### Design Tokens to Add to Tailwind Config

```javascript
// tailwind.config.js - Extended theme
extend: {
  fontSize: {
    // Standardized type scale
    'xs': ['0.75rem', { lineHeight: '1.4' }],      // 12px
    'sm': ['0.875rem', { lineHeight: '1.6' }],     // 14px  
    'base': ['1rem', { lineHeight: '1.6' }],       // 16px
    'lg': ['1.125rem', { lineHeight: '1.6' }],     // 18px
    'xl': ['1.25rem', { lineHeight: '1.3' }],      // 20px
    '2xl': ['1.5rem', { lineHeight: '1.3' }],      // 24px
    '3xl': ['1.875rem', { lineHeight: '1.3' }],    // 30px
  },
  spacing: {
    // Standardized spacing (already good)
  },
  boxShadow: {
    'sm': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    'md': '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    'lg': '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
    'xl': '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
  },
  transitionDuration: {
    'fast': '150ms',
    'normal': '200ms',
    'slow': '300ms',
  },
}
```

### Global CSS Additions

```css
/* Add to globals.css */

/* Fix body font size */
body {
  font-size: 1rem; /* Change from 1.25rem */
}

/* Standardized transition classes */
.transition-fast {
  transition-duration: 150ms;
  transition-timing-function: ease-out;
}

.transition-normal {
  transition-duration: 200ms;
  transition-timing-function: ease-out;
}

.transition-slow {
  transition-duration: 300ms;
  transition-timing-function: ease-out;
}
```

---

## 10. Priority Fixes

### Critical (Fix Immediately)

1. **Email Font Stack**
   - File: `app/lib/email/smtp.ts`
   - Change system fonts to Nunito/Poppins or use web-safe fallback that matches branding

2. **Body Font Size**
   - File: `app/app/globals.css` line 154
   - Change `font-size: 1.25rem` to `font-size: 1rem` for better readability

### High Priority

3. **Border Radius Standardization**
   - Replace `rounded-2xl` with `rounded-lg` in EventCard.tsx
   - Remove `rounded-xl` usage, use `rounded-lg`

4. **Shadow Consistency**
   - Audit all avatar shadows → standardize to `shadow-xl`
   - Card hover shadows → `hover:shadow-md` (standard), `hover:shadow-lg` (clickable)

5. **Button Font Weight**
   - Confirm all buttons use `font-semibold` (currently correct)
   - Document that badges use `font-bold` intentionally

### Medium Priority

6. **Animation Durations**
   - Replace one-off durations with standard fast/normal/slow
   - Use `transition-colors` instead of `transition-all` where appropriate

7. **Text Size Variations**
   - Audit large text (text-5xl) usage - reserve for special displays
   - Ensure modal titles consistently use `text-lg` unless hero modal

### Low Priority

8. **Padding Variations**
   - Standardize card padding to `p-6`
   - Button padding to `px-4 py-2` (small/default) or `px-6 py-3` (large)

9. **Gap Consistency**
   - Default horizontal gap: `gap-2` (tight) or `gap-3` (normal)
   - Default vertical gap: `gap-4`

---

## 11. Component Style Reference

### Quick Reference Table

| Component | Font | Size | Weight | Padding | Radius | Shadow | Transition |
|-----------|------|------|--------|---------|--------|--------|------------|
| **Button** | Poppins | sm | 600 | px-4 py-2 | md | 3D effect | 150ms |
| **Card** | Nunito | base | 400 | p-6 | lg | hover:md | 200ms |
| **Input** | Nunito | base | 400 | Mantine | md | focus ring | 200ms |
| **Label** | Nunito | sm | 700 | - | - | - | - |
| **Badge** | Nunito | xs | 700 | px-3 py-1 | md | none | - |
| **Modal Title** | Poppins | lg | 600 | - | - | - | - |
| **Card Title** | Poppins | xl | 700 | - | - | - | - |
| **H1** | Poppins | 3xl | 700 | - | - | - | - |
| **H2** | Poppins | 2xl | 700 | - | - | - | - |
| **H3** | Poppins | xl | 700 | - | - | - | - |

---

## 12. Implementation Checklist

### Phase 1: Critical Fixes
- [ ] Fix email template fonts (`app/lib/email/smtp.ts`)
- [ ] Update body font-size from 1.25rem to 1rem (`app/app/globals.css`)
- [ ] Add standardized transition utilities to globals.css

### Phase 2: Component Standardization
- [ ] Audit and fix border radius (remove xl/2xl/3xl)
- [ ] Standardize card hover shadows
- [ ] Standardize avatar shadows
- [ ] Update EventCard rounded-2xl to rounded-lg

### Phase 3: Animation Refinement
- [ ] Replace hardcoded durations with duration-fast/normal/slow
- [ ] Use specific transition properties instead of transition-all
- [ ] Document animation usage in components

### Phase 4: Documentation
- [ ] Create component example file showing all variants
- [ ] Add Storybook or similar component documentation
- [ ] Document when to use each font weight
- [ ] Create decision tree for shadow levels

---

## 13. Maintenance Guidelines

### When Adding New Components

1. **Typography**
   - Use Nunito for body text
   - Use Poppins for headings and buttons
   - Follow the font size scale (no arbitrary sizes)

2. **Colors**
   - Always use CSS custom properties (`--primary`, `--background`, etc.)
   - Never use hardcoded color values
   - Use semantic colors (`--success`, `--warning`, etc.) for states

3. **Spacing**
   - Use the standard spacing scale (space-sm through space-2xl)
   - Card padding should be `p-6`
   - Use `gap-4` for vertical stacks, `gap-2` or `gap-3` for horizontal

4. **Border Radius**
   - Buttons/Inputs/Badges: `rounded-md`
   - Cards/Modals/Containers: `rounded-lg`
   - Avatars/Icons: `rounded-full`
   - Never use `rounded-xl` or `rounded-2xl`

5. **Shadows**
   - Default cards: no shadow or `shadow-sm`
   - Hover cards: `hover:shadow-md`
   - Modals/Popovers: `shadow-lg`
   - Hero elements: `shadow-xl`

6. **Animations**
   - Quick feedback: `transition-colors duration-150`
   - Hover effects: `transition-all duration-200`
   - Layout changes: `duration-300`
   - Always use `ease-out`

### Code Review Checklist

- [ ] Uses Poppins for headings, Nunito for body?
- [ ] Uses CSS custom properties for colors?
- [ ] Follows spacing scale (no arbitrary values)?
- [ ] Uses standard border radius values?
- [ ] Shadow usage matches elevation guidelines?
- [ ] Animation duration is standardized?
- [ ] Font weight is appropriate for element type?

---

## Conclusion

The Adams Family Wishlist project has a **strong foundational design system** with excellent color theming, proper use of design tokens, and good component abstraction. The main issues are:

1. **Inconsistency in application** - Design tokens exist but aren't always followed
2. **Email templates** - Use different fonts (critical branding issue)
3. **Border radius proliferation** - Too many radius values (xl, 2xl, 3xl)
4. **Shadow variations** - Multiple shadow levels used inconsistently
5. **Animation durations** - Several different timings without clear reasoning

**Impact:** Medium - The app looks good overall, but these inconsistencies create subtle "off" feelings and maintenance burden.

**Effort to Fix:** Low-Medium - Most fixes are find-and-replace operations. The hardest part is the email template font issue which may require web font hosting consideration.

**Recommended Approach:**
1. Fix critical issues (email fonts, body font size) immediately
2. Standardize component patterns in one PR
3. Add linting rules to prevent regression
4. Create visual component documentation for reference

---

**End of Audit**
