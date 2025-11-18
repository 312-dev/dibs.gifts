# Adams Family Wishlist — Combined UI Style Guide & Action Plan

Date: 2025-11-18
Sources synthesized: STYLE_GUIDE_gpt.md (Copilot audit), STYLE_GUIDE_claude.md, STYLE_GUIDE_gemini.md

---

## Executive Summary

All three guides broadly agree on the system’s foundations: Mantine as the base component library, Tailwind for utility styling, CSS custom properties with an OKLCH palette, and a two-font policy (Poppins for headings, Nunito for body). Inconsistencies remain in a few areas (fonts in emails and previews, hardcoded colors, radius/shadow/animation drift). This document defines the canonical standards and a pragmatic plan to converge the codebase.

---

## Canonical Standards (Use These Going Forward)

### Typography
- Fonts: Poppins for headings (`font-heading`), Nunito for body (`font-sans`).
- Don’t use `font-mono` outside code or data tables; prefer `font-heading` for prominent numeric/ID displays if needed.
- Recommended scale and weights:
  - H1: Poppins, `text-3xl`, `font-bold`
  - H2: Poppins, `text-2xl`, `font-bold`
  - H3 (Card/Modal titles): Poppins, `text-xl`, `font-bold`
  - Body: Nunito, `text-base`, `font-normal`
  - Body small: Nunito, `text-sm`, `font-normal`
  - Button: Poppins or Nunito (team prefers Nunito in current impl), `text-sm`, `font-semibold`
  - Label: Nunito, `text-sm`, `font-bold`
  - Badge: Nunito, `text-xs`, `font-bold`, uppercase optional

Note: Verify actual base body size in `globals.css`. If currently > 16px, consider normalizing to 16px (`1rem`) unless a larger base is product-intentional.

### Color & Theming
- Always use semantic tokens via CSS variables/Tailwind theme:
  - Surfaces: `bg-background`, `bg-card`, `bg-popover`; Text: `text-foreground`, `text-card-foreground`.
  - Brand: `bg-primary text-primary-foreground`; Secondary/Accent similarly.
  - States: `destructive`, `success`, `warning`, `info` families.
- Avoid hardcoded Tailwind palette classes (e.g., `bg-red-50`, `text-gray-700`) and raw hex/oklch in components.
- Mantine colors: prefer semantic mapping rather than `color: 'red'|'green'` in APIs.

### Spacing
- Use the 4pt Tailwind scale consistently.
- Defaults:
  - Button padding: default `px-4 py-2`; large `px-6 py-3`.
  - Card padding: `p-6` (or Mantine `padding="lg"`).
  - Modal padding: `p-6` or `padding="lg"`.
  - Vertical stacks: `gap-4`; horizontal controls: `gap-2` or `gap-3`.

### Border Radius
- Standardize to the design tokens defined in Tailwind config:
  - Buttons/Inputs/Badges: `rounded-md`
  - Cards/Modals/Containers: `rounded-lg`
  - Avatars: `rounded-full`
- Avoid `rounded-xl/2xl/3xl` unless a special hero treatment is explicitly designed.

### Shadows & Elevation
- Elevation levels:
  - None: `shadow-none`
  - Subtle: `shadow-sm` (resting cards)
  - Default: `shadow-md` (hover cards, dropdowns)
  - Raised: `shadow-lg` (modals/popovers)
  - Floating: `shadow-xl` (rare, hero or sticky emphasis)
- Use the 3D button effect only for designated filled/primary buttons for brand personality; keep others consistent.

### Animations & Transitions
- Durations: fast 150ms, default 200ms, moderate 300ms; avoid one-offs like 500ms/700ms unless justified.
- Prefer `transition-colors`/`transition-transform` over `transition-all` where possible; easing `ease-out` by default.
- Reuse defined keyframes in Tailwind config (`accordion-down`, `fade-in`, `zoom-in`, etc.).

### Components (Mantine + Tailwind Overlay)
- Button: use Mantine variants (`filled`, `outline`, `light`, `subtle`) plus Tailwind overlay for brand flair. Keep `font-semibold`, `text-sm` by default.
- Input/Select/Textarea: consistent focus ring (`ring-2 ring-ring ring-offset-2` via classNames), tokens for borders/background/placeholder.
- Card/Modal: unify padding via Mantine props; Tailwind only for minor layout and motion.

---

## Confirmed Deviations To Fix

- Priority UI (`PriorityRegion.tsx`): hardcoded palette classes (`bg-red-50`, `border-red-300`, `text-gray-700`, etc.). Replace with semantic tokens or a status → token map.
- Notifications: `notifications.show({ color: 'red'|'green' })` in dialogs. Map to semantic Mantine color derived from theme (e.g., `color: 'success' | 'danger'` tied to theme tokens if available) or remove explicit color when not needed.
- Preview HTMLs (`preview-*.html`): using Inter font; swap to Poppins/Nunito to match product branding.
- Email templates (`app/lib/email/smtp.ts`): system font stack; align with Nunito/Poppins or acceptable web-safe fallback that approximates brand.
- Inconsistencies in radius/shadow across feature code: use standardized levels above.
- Mixed card/modal paddings: prefer Mantine `padding` prop over hardcoded Tailwind paddings inside subcomponents when feasible.

---

## Implementation Plan (Best Plan of Attack)

Phase 1 — High-Impact, Low-Risk (1 PR)
- Replace hardcoded colors:
  - Refactor `PriorityRegion.tsx` to use a semantic status map (see snippet below).
  - Update `notifications.show` calls to use semantic colors or rely on default.
- Typography hygiene:
  - Replace any lingering `font-mono` in app UI with `font-heading` (for prominent tokens) or `font-sans` (general).
- Preview & Emails:
  - Update preview HTMLs to load Poppins/Nunito.
  - Align email font stack to Nunito/Poppins (or closest web-safe alternatives); verify rendering in common clients.

Phase 2 — Component Standardization (1–2 PRs)
- Radius: replace `rounded-xl/2xl/3xl` usages with `rounded-lg` (containers) or `rounded-md` (controls).
- Shadows: normalize avatar/card/modal shadows to the elevation system.
- Cards/Modals: move hardcoded `p-6` in subcomponents to Mantine `padding` where practical; keep Tailwind for layout tweaks.

Phase 3 — Motion Consistency (1 PR)
- Replace non-standard durations with 150/200/300ms.
- Use `transition-colors`/`transition-transform` instead of `transition-all` where the scope is clear.

Phase 4 — Guardrails & Docs (1 PR)
- Add lint rules/codemods:
  - Forbid `font-mono` outside a whitelist.
  - Disallow hardcoded palette classes (e.g., `/bg-(red|blue|gray)-/`) in app code; allow in charts or special cases via inline comment.
- Add a condensed component reference (or Storybook) showing canonical variants.
- Cross-link this doc from `STYLE_GUIDE.md` and team onboarding.

---

## Reference Snippets

Status → Token Map for Priority Surfaces
```tsx
// priorityTheme.ts
export const priorityTheme = {
  HIGH: {
    badge: 'bg-destructive/10 text-destructive-foreground',
    region: 'bg-destructive/10 border-destructive',
    hover: 'bg-destructive/20',
  },
  MEDIUM: {
    badge: 'bg-warning/10 text-warning-foreground',
    region: 'bg-warning/10 border-warning',
    hover: 'bg-warning/20',
  },
  LOW: {
    badge: 'bg-info/10 text-info-foreground',
    region: 'bg-info/10 border-info',
    hover: 'bg-info/20',
  },
} as const;
```

Card/Modal Padding via Mantine Props
```tsx
<MantineCard padding="lg" radius="lg" withBorder className="hover:shadow-md transition-colors duration-200" />
<MantineModal padding="lg" radius="lg" />
```

Notifications with Semantics
```ts
notifications.show({ title: 'Success', message: 'Saved', color: 'success' });
// Or omit color and rely on theme defaults if preferred
```

---

## Success Criteria & Verification
- Visual QA: buttons, inputs, cards, and modals show consistent typography, spacing, radius, and elevation across key pages.
- Theming: no hardcoded palette utilities remain in app components; all colors flow from tokens.
- Motion: durations are standardized to 150/200/300ms; easing is `ease-out`.
- Emails/previews: fonts match app branding.
- Tooling: lints prevent regression (hardcoded colors, `font-mono` misuse).

---

## Maintenance Checklist (For PR Reviews)
- [ ] Headings use Poppins; body uses Nunito.
- [ ] Colors use tokens; no hardcoded palette utilities/hex.
- [ ] Spacing adheres to the 4pt scale and component defaults.
- [ ] Radius uses `rounded-md` (controls) or `rounded-lg` (containers); no `xl/2xl/3xl` unless approved.
- [ ] Shadows match the elevation system.
- [ ] Animations use 150/200/300ms and `ease-out`.
- [ ] Mantine props used for base spacing/radius; Tailwind augments, not replaces.

---

This combined guide is the definitive reference. Treat it as the contract between design and engineering; deviations should be intentional and documented.
