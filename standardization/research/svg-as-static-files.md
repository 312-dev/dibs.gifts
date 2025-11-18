# SVGs Handled as Static Files Instead of Components

**Finding:** The project uses SVG images as static files from the `public` directory, which limits their flexibility.

**File Involved:**
- The `app/public` directory contains several SVG files (e.g., `add-friend.svg`, `gift.svg`, `group.svg`).

**Description:**
These SVGs are likely used in the application via standard `<img>` tags or as CSS background images, pointing to their static URLs.

**Impact:**
- **Limited Styling Flexibility**: When an SVG is used as a static file (e.g., `<img src="/gift.svg" />`), its internal properties like `fill` and `stroke` cannot be dynamically styled with CSS or Tailwind classes. This makes it impossible to change an icon's color on hover or to match the current theme (light/dark mode) without creating separate SVG files for each color variation.
- **Performance**: While minor, each SVG served from the `public` directory results in a separate network request.
- **Inconsistent with Modern Practices**: The standard practice in modern React/Next.js applications is to import SVGs directly as React components. This allows them to be manipulated with props and styled dynamically.

**Recommendation:**
To improve flexibility and performance, SVGs should be treated as components.

1.  **Convert SVGs to React Components**: Move the SVG files from the `app/public` directory into a dedicated component folder, such as `app/shared/components/icons`.
2.  **Use a Tool like SVGR**: Configure your build process to transform SVG imports into React components. Next.js has built-in support for this, which can be configured in `next.config.js`. This allows you to use SVGs like any other component:
    ```jsx
    import GiftIcon from '@app/shared/components/icons/gift.svg';

    // ...

    <GiftIcon className="w-6 h-6 text-primary" />
    ```
3.  **Benefits of This Approach**:
    - **Dynamic Styling**: The icon's color, size, and stroke can be controlled with Tailwind classes passed via props.
    - **Reduced Network Requests**: The SVG is inlined and bundled with your JavaScript, eliminating separate HTTP requests.
    - **Better Reusability**: The icons become a fully integrated part of your component library.
