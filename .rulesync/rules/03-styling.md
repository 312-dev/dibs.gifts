---
targets:
  - '*'
root: false
description: "This document provides guidelines for styling components and pages in the Adams Family Wishlist project."
---
# 03: Styling Guidelines

This document provides guidelines for styling components and pages in the Adams Family Wishlist project.

## 1. Core Styling Philosophy

The project uses a utility-first CSS approach with [Tailwind CSS](https://tailwindcss.com/) and a component library, [DaisyUI](https://daisyui.com/), to ensure a consistent and maintainable design system.

**The primary rule is to use DaisyUI components and Tailwind utility classes whenever possible and avoid writing custom CSS.**

## 2. DaisyUI Integration

**DaisyUI is the foundation of our component library.** All UI development must adhere to its principles and leverage its components.

*   **Required Reading:** Before making any UI changes, you **must** reference the official DaisyUI instructions located at:
    *   **`/.github/instructions/assets/daisyui.instructions.md`**

*   **Component Usage:**
    *   Always prefer using a pre-built DaisyUI component (`btn`, `card`, `modal`, etc.) over building one from scratch with utility classes.
    *   Customize DaisyUI components using Tailwind utilities (e.g., `<button class="btn btn-primary w-full">`).

*   **Theming:** The application is themed using DaisyUI's theming system. Colors should be referenced via semantic names (`primary`, `secondary`, `base-100`, etc.) to support theme changes. Avoid using hard-coded colors (e.g., `bg-blue-500`) unless absolutely necessary for a specific, non-themeable element.

## 3. Custom Components vs. Utilities

*   **Use DaisyUI Components First:** If a DaisyUI component exists for your use case, use it.
*   **Compose with Utilities:** If you need a layout or a simple custom element, build it using Tailwind's utility classes (`flex`, `grid`, `p-4`, `rounded-lg`, etc.).
*   **Create New Components:** Only create a new, reusable component in `app/shared/ui/` or `app/shared/components/` if the pattern is complex and will be used in multiple places.

## 4. Responsive Design

All UI elements must be responsive and work well on all screen sizes, from mobile to desktop.

*   Use Tailwind's responsive prefixes (`sm:`, `md:`, `lg:`) to apply styles at different breakpoints.
*   Test your changes on different screen sizes.

## 5. Icons

The project uses icons from the [Lucide React](https://lucide.dev/guide/packages/lucide-react) library.

*   **Usage:** Import icons directly from `lucide-react`.
    ```tsx
    import { UserPlus, Shield } from 'lucide-react';

    // ...
    <UserPlus className="mr-2 h-4 w-4" />
    ```
*   **Consistency:** Use a consistent size and stroke width for icons within the same context.
