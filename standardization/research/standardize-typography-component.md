# Lack of a Standardized Typography Component

**Finding:** The project lacks a standardized component for rendering text, leading to inconsistent application of typographic styles.

**Files Involved:**
- `app/app/dashboard/page.tsx`
- `app/widgets/dashboard/WelcomeBanner.tsx`
- Various other components across the application.

**Description:**
The project currently uses at least three different methods for rendering and styling text, often within the same component:

1.  **Mantine's `<Text>` component**: Applying styles from the Mantine theme (e.g., `<Text size="sm" c="dimmed">`).
2.  **Semantic HTML tags**: Using `<h1>`, `<p>`, `<span>`, etc., which receive base styling from `globals.css`.
3.  **Tailwind utility classes**: Applying classes like `text-lg`, `font-bold`, `text-muted-foreground` directly to elements.

This results in a mix of approaches, such as using `<h2 className="text-2xl">` for a title and then `<Text c="dimmed">` for a subtitle in the same component.

**Impact:**
- **Inconsistent Visuals**: Without a single source of truth, it's easy for slightly different font sizes, weights, and colors to be used for the same semantic purpose, leading to a less polished UI.
- **No Centralized Control**: If you want to update your typographic scale (e.g., make all `body-large` text a bit bigger), you have to hunt down every instance where it was applied, whether via a Mantine prop, a Tailwind class, or a global style.
- **Developer Confusion**: Developers are faced with multiple valid options for styling text, leading to inconsistent application and increased cognitive overhead.

**Recommendation:**
Create a single, standardized `<Typography>` component to act as the sole entry point for rendering text blocks.

1.  **Create a `<Typography>` Component**: This component would be the single source of truth for all text styles.
2.  **Define Variants**: The component should have a `variant` prop that maps to your design system's typographic scale. This would be configured using `cva` to apply the correct combination of Tailwind classes.
    ```tsx
    <Typography variant="heading-1">Page Title</Typography>
    <Typography variant="body-large">Some paragraph text.</Typography>
    <Typography variant="caption" as="p">A small caption.</Typography>
    ```
3.  **Component API**:
    - The `variant` prop would apply the correct combination of Tailwind classes for font size, weight, line height, and color.
    - An `as` prop would allow changing the underlying HTML element (e.g., `h1`, `p`, `span`) for semantic correctness without affecting the style.
4.  **Benefits**:
    - **Single Source of Truth**: Your entire typographic scale is defined and managed in one place.
    - **Guaranteed Consistency**: All text in the application will be perfectly consistent with your design system.
    - **Simplified Maintenance**: Updating a text style becomes as easy as changing one line in the `<Typography>` component's `cva` configuration.
    - **Improved Developer Experience**: Provides a clear, simple, and declarative API for developers.
