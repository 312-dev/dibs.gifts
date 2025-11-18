# Inconsistent Styling Props (className vs. Mantine Props)

**Finding:** There is an inconsistent mix of using the `className` prop with Tailwind classes and using Mantine's style props (e.g., `p`, `m`, `w`, `h`, `pos`) for layout and spacing.

**Files Involved:**
- `app/app/dashboard/page.tsx`
- `app/widgets/dashboard/WelcomeBanner.tsx`
- `app/shared/ui/button.tsx`
- (And many other components)

**Description:**
Within components, styling is applied using two different paradigms simultaneously:

1.  **Tailwind Classes**: The `className` prop is used to apply Tailwind utility classes for layout, spacing, and other styles (e.g., `className="justify-between items-center"`).
2.  **Mantine Style Props**: Mantine's shorthand props are used for the same purpose (e.g., `p="md"`, `w="100%"`, `fullWidth`).

The custom `Button` component in `app/shared/ui/button.tsx` even mixes these by accepting a Mantine-style `fullWidth` prop while its core styling is managed by `cva` and Tailwind.

**Impact:**
- **Cognitive Overhead**: Developers must constantly choose between two valid methods for styling, leading to inconsistent code.
- **Debugging Difficulty**: When a style is incorrect, developers have to check both the `className` string and multiple individual style props on the component.
- **Incomplete Abstraction**: The goal of a shared UI library is to create a consistent API. Allowing two different ways to apply styles (`className` vs. props) undermines this. For example, should a developer use `<Button fullWidth />` or `<Button className="w-full" />`?

**Recommendation:**
Establish a clear standard to unify the styling approach.

1.  **Prefer `className` with Tailwind**: Given the project's investment in a custom Tailwind-based design system, the standard should be to **prefer using the `className` prop with Tailwind utility classes for all styling**, including layout and spacing.
2.  **Discourage Mantine Style Props**: Consider adding a custom ESLint rule to disallow the use of Mantine's layout and spacing props (`p`, `m`, `w`, `h`, `mt`, `py`, etc.) on your custom wrapper components. This would enforce the use of Tailwind.
3.  **Refactor Wrapper Components**: Gradually refactor the shared UI components to rely solely on `tailwind-merge` and `cva` for styling. Remove the pass-through of Mantine-specific style props like `fullWidth` in favor of a `className` approach. This will create a more consistent and Tailwind-native developer experience.
