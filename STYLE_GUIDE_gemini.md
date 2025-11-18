# Adams Family Wishlist - Style Guide

This document outlines the official style guide for the Adams Family Wishlist application. Its purpose is to ensure a consistent, cohesive, and high-quality user interface across the entire project.

---

## 1. Typography

The typographic scale is designed for clarity and hierarchy. We use two primary fonts:

- **Headings:** `Poppins` (`font-heading`) - Used for all titles, section headers, and prominent text to convey a strong, modern feel.
- **Body:** `Nunito` (`font-sans`) - Used for all paragraphs, labels, inputs, and other general-purpose text for its excellent readability.

### Font Usage:

| Element | Font Family | Notes |
| :--- | :--- | :--- |
| Page Titles (`h1`) | `font-heading` | Large and prominent. |
| Section Titles (`h2`, `h3`) | `font-heading` | Clearly delineate content blocks. |
| Card/Modal Titles | `font-heading` | Consistent with section titles. |
| Body Text | `font-sans` | Default for all readable content. |
| Buttons | `font-sans` | Ensure button labels are clear and legible. |
| Input Fields | `font-sans` | For both the input value and placeholder text. |

**Finding:** The audit revealed one instance of `font-mono` in `InviteMembersDialog.tsx`, which has been corrected to `font-heading` to maintain consistency.

---

## 2. Color Palette

Colors are managed via CSS variables in `globals.css` and exposed through `tailwind.config.js`. This allows for easy theming and ensures consistency. **Never use hardcoded hex values or color names in components.**

### Core Palette:

| Name | Tailwind Class | Usage |
| :--- | :--- | :--- |
| Primary | `primary` | The main brand color for buttons, links, and active states. |
| Secondary | `secondary` | For less prominent actions and highlights. |
| Background | `background` | The base page background color. |
| Foreground | `foreground` | The default text color. |
| Card | `card` | The background color for card and modal elements. |
| Muted | `muted` | For subtle backgrounds and secondary text. |
| Border | `border` | The default border color for components like cards and inputs. |

### Semantic Colors:

| Name | Tailwind Class | Usage |
| :--- | :--- | :--- |
| Destructive / Danger | `destructive` / `danger` | For error states, delete actions, and warnings. |
| Success | `success` | For success messages and positive feedback. |
| Warning | `warning` | For non-critical warnings and alerts. |
| Info | `info` | For informational messages. |

**Finding:** The audit found hardcoded colors in `PriorityRegion.tsx` (`bg-red-50`, `text-gray-700`, etc.). These should be refactored to use the semantic colors from the Tailwind config (e.g., `bg-destructive/10`, `text-destructive-foreground`). The `notifications.show` calls also use hardcoded `red` and `green` values, which should be updated to use theme colors.

---

## 3. UI Metrics

Consistency in spacing, borders, and shadows creates a polished and predictable UI.

### Spacing:

- **Scale:** Use Tailwind's default 4-point grid system for all padding, margins, and gaps (e.g., `p-4`, `m-2`, `gap-8`).
- **Application:**
  - **Component-Internal:** Use padding to create space within components (e.g., `p-6` in cards).
  - **Component-External:** Use margins or `gap` (in Flexbox/Grid) to create space between components.

### Border Radius:

The application uses a standardized border-radius scale defined in `tailwind.config.js`:

| Name | Tailwind Class | Usage |
| :--- | :--- | :--- |
| Small | `rounded-sm` | For small elements like checkboxes. |
| Medium | `rounded-md` | The default radius for most components (inputs, cards). |
| Large | `rounded-lg` | For larger containers or standout elements. |
| Full | `rounded-full` | For circular elements like avatars. |

**Finding:** The usage of `rounded-full` and `rounded-sm` is acceptable as they fit specific use cases. The key is to consistently use `rounded-md` or `rounded-lg` for all standard rectangular components.

### Shadows:

- **`shadow-sm`**: For subtle elevation on smaller elements like avatars.
- **`shadow-md`**: For standard elevation, often used on hover for interactive elements like cards.
- **`shadow-lg`**: For prominent elements that need to stand out, such as open modals.

---

## 4. Core Components

### Buttons:

- **Sizing:** Buttons should adhere to the standard sizes: `sm`, `default`, `lg`, and `icon`.
- **Variants:** Use the defined variants (`default`, `destructive`, `outline`, `secondary`, `ghost`, `link`) for all button instances.

### Inputs:

- **Styling:** All text inputs should use the `Input` component, which standardizes text size, padding, border color, and focus states (`ring-2 ring-ring`).
- **Labels:** Labels should be clear, concise, and use the `Label` component.

### Cards & Modals:

- **Styling:** Both `Card` and `Modal` components share a common base style with a consistent background color (`bg-card`), border (`border-border`), and shadow.
- **Padding:** Use consistent internal padding (`p-6` or `p-lg`).

**Finding:** The component audit shows a good level of consistency, largely due to the recent refactor to use styled Mantine components. The `Card` component's sub-components (`CardHeader`, `CardContent`) use hardcoded padding (`p-6`), which should be updated to use Mantine's `padding` prop for better theme alignment.

---

## 5. Animations & Transitions

- **Standard Duration:** All transitions should use a consistent duration, `duration-150` or `duration-200`, to feel responsive but not jarring.
- **Standard Easing:** Use Tailwind's default `ease-out` for most transitions.
- **Keyframes:** The `tailwind.config.js` defines several keyframe animations (`accordion-down`, `fade-in`, `zoom-in`). These should be used for their intended purposes to ensure a consistent motion language.

**Finding:** Animation usage is consistent. The `Card` hover effect (`transition-all duration-200 hover:-translate-y-0.5`) is a good example of a standard micro-interaction that could be applied to other interactive elements.

---

This style guide is a living document and should be updated as the application evolves. By adhering to these standards, we can build a more beautiful, consistent, and maintainable product.
