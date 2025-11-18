# Adams Family Wishlist – Copilot UI Audit

_Revision: 2025-11-18_

This document catalogs the UI/UX inconsistencies surfaced during the recent codebase-wide audit and recommends specific remediation steps. It supplements the existing style guide by calling out concrete file-level deltas still outstanding.

## Scope & Method
- Reviewed app-wide tokens (`app/app/globals.css`, `app/tailwind.config.js`), Mantine/Tailwind integration (`app/lib/theme/**`, `app/app/layout.tsx`).
- Sampled shared primitives (`app/shared/ui`, `app/shared/components/**`).
- Inspected representative feature surfaces (Groups, Dashboard, Events, Preview HTML files) plus static assets for regressions.

## High-Level Summary
1. **Typography drift**: Several interactive touchpoints override the sanctioned Nunito/Poppins stack with `font-mono` or legacy fonts.
2. **Color tokens bypassed**: Priority and notification surfaces hard-code Tailwind palette classes/strings instead of the OKLCH token stack.
3. **Spacing/shadow variance**: Buttons, cards, and previews apply bespoke padding/shadow rules that diverge from shared primitives, reintroducing visual noise.
4. **Docs mismatch**: `STYLE_GUIDE_gemini.md` currently reports fixes that have not landed, risking misinformation for future contributors.

## Detailed Findings & Suggestions

### 1. Typography
- `app/shared/components/JoinGroupDialog.tsx`: Join code input uses `font-mono`; swap to `font-sans`/`font-heading` plus `tracking-[0.3em]` utility so the visual width remains while respecting font policy.
- `app/shared/components/InviteMembersDialog.tsx`: Displayed invite code still renders with `font-heading` (acceptable) but earlier versions showed `font-mono`. Re-validate and keep doc in sync after final choice.
- `preview-dashboard.html` plus other preview HTML files still import Inter via Google Fonts. Update to Poppins/Nunito to match production branding.
- Recommendation: add lint rule or codemod to flag `font-mono` usage outside code blocks.

### 2. Color & Tokens
- `app/widgets/dashboard/PriorityRegion.tsx`: Uses literal Tailwind semantic colors (`bg-red-50`, `text-slate-700`, etc.). Replace with CSS variable-backed utilities (e.g., `bg-[var(--danger-bg)]`) or map to theme tokens to keep OKLCH palette in sync when branding changes.
- `notifications.show` calls across dialogs (Join/Invite) hard-code `color: 'red' | 'green'`. Prefer semantic Mantine colors derived from theme to maintain dark-mode parity.
- Ensure `priorityConfig` or similar config objects store token names rather than baked classes so future palette shifts are single-source.

### 3. Spacing, Radius & Shadows
- Shared `Button` component enforces consistent sizing, but feature-specific buttons (e.g., regen button in `InviteMembersDialog`) add custom `shadow`/`translate` effects. Consider wrapping in `Button` variants instead of bespoke classNames.
- `Card` derivative components (`CardHeader`, `CardContent`) still use hardcoded `p-6`. Prefer Mantine spacing props (`p="lg"`) to automatically track theme scale tweaks.
- Preview HTMLs (dashboard, wishlist, group detail) mix `px-5` with `px-6`. Align to 4pt scale to avoid micro-misalignment when embedding marketing shots.

### 4. Animation & Interaction
- Animations largely centralized, but drag targets (PriorityRegion) and cards sometimes specify custom `transition` durations/hovers. Standardize on `duration-200 ease-out` via shared utility class to keep motion language cohesive.

### 5. Documentation Integrity
- `STYLE_GUIDE_gemini.md` states certain fixes (“font-mono removed”) that are not yet true. After remediation, update that doc; until then, add a changelog section noting pending work to avoid misleading contributors.

## Recommended Next Steps
1. **Typography clean-up sprint**
   - Replace all residual `font-mono` usages in app surfaces (JoinGroupDialog, any invite displays, marketing previews) with approved classes.
   - Automate detection via ESLint custom rule (`no-font-mono` outside whitelist) or project-wide codemod.
2. **Color token refactor**
   - Introduce a typed priority color map referencing CSS variables and update `PriorityRegion.tsx` + related widgets.
   - Replace hardcoded Mantine notification colors with theme lookups.
3. **Component hardening**
   - Audit `shared/components` for shadow/padding variants; ensure features compose them instead of restyling inline.
4. **Documentation alignment**
   - Once code changes land, refresh `STYLE_GUIDE_gemini.md` and cross-link this audit document so future contributors see historical context.

By addressing the above, the UI will remain faithful to the defined design system, reduce drift in future features, and keep documentation trustworthy.
