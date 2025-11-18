# Redundant Card Hover Effect

**Finding:** The project has a redundant hover effect defined for the `Card` component.

**Files Involved:**
- `app/shared/ui/card.tsx`
- `app/globals.css`

**Description:**
The `Card` component in `app/shared/ui/card.tsx` uses a Tailwind utility class `hover:-translate-y-0.5` to apply a hover effect.

At the same time, `app/globals.css` defines a global style for `.mantine-Card-root:hover` with a similar `transform: translateY(-2px)` effect.

**Impact:**
This creates two competing `transform` styles on hover. While `tailwind-merge` might handle this, it's better to have a single source of truth for this styling.

**Recommendation:**
Consolidate the hover effect. The preferred approach is to rely on the Tailwind utility class in the component wrapper.

**Action:**
Remove the following CSS from `app/globals.css`:

```css
.mantine-Card-root:hover {
  transform: translateY(-2px);
}

.mantine-Card-root {
  /* ... */
  transition: transform 0.2s ease-out;
}
```
