# Over-reliance on Global CSS Overrides and `!important`

**Finding:** The project frequently uses global CSS overrides with `!important` to style Mantine components, which can lead to maintenance challenges.

**File Involved:**
- `app/app/globals.css`

**Description:**
The `app/globals.css` file contains several rules that target base Mantine component classes or generic HTML tags and use `!important` to enforce styles.

Examples:
```css
/* In app/globals.css */

.mantine-Card-root {
  box-shadow: none !important;
}

.mantine-Button-root {
  box-shadow: none !important;
}

nav {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08) !important;
}
```

**Impact:**
1.  **Reduced Maintainability**: This practice scatters styling logic. To understand a component's final appearance, a developer must check the component file, its wrapper, *and* the global stylesheet. This makes the system harder to reason about.
2.  **Specificity Conflicts**: The use of `!important` is often a symptom of "specificity wars," where styles become difficult to override. This can lead to a fragile styling system where more `!important` tags are needed over time.
3.  **Lack of Encapsulation**: The styling for a component should ideally be self-contained. Global overrides break this encapsulation.
4.  **Unintended Side Effects**: The overly broad `nav` selector will apply a shadow to *every* `<nav>` element in the application, which may not always be the desired behavior.

**Recommendation:**
The goal should be to make the wrapper components in `app/shared/ui` the single source of truth for component styling.

1.  **Handle Styling in Wrappers**: Instead of globally disabling Mantine's default `box-shadow`, this should be handled within the `Card` and `Button` wrapper components in `app/shared/ui`. Mantine components often provide props to control these styles (e.g., `shadow="none"`). If a prop is not available, applying a Tailwind utility class like `shadow-none` in the wrapper is preferable to a global override.
2.  **Create Specific Components**: For styles like the `nav` shadow, create a dedicated component (e.g., `Navbar.tsx`) that encapsulates the structure and styling. This avoids applying styles to unintended elements.
