# Best Practice Violations

This document tracks known deviations from the project's established best practices as outlined in the `/.github/instructions/` directory.

*   **Purpose:** To log technical debt and areas for future improvement.
*   **Process:** When a violation is identified, it should be added to this list.
    1.  Add a new entry under "Identified Violations" describing the issue and the file location.
    2.  If the violation is minor and you are already working in the file, you may fix it directly.
    3.  If the violation is significant, note it here and ask if a new task should be created in `/BACKLOG.md` to address it later.

---

## Identified Violations

### Intentional Design Deviations (Acceptable)

These are **intentional design choices** that deviate from standard guidelines but are kept for brand personality and UX:

1. **Gradient Buttons on Dashboard** ([dashboard/page.tsx:53](app/app/dashboard/page.tsx#L53))
   - Uses custom gradient: `bg-gradient-to-r from-primary via-primary/85 to-primary/70`
   - **Reason:** Creative branding element that adds personality to the dashboard
   - **Status:** Intentional, keep as-is

2. **3D Button Effects** ([globals.css:355-388](app/app/globals.css#L355-L388))
   - Custom `.btn-3d` classes with OKLCH color functions
   - **Reason:** Unique brand signature that enhances button interaction
   - **Status:** Intentional, keep as-is (consider adding browser fallback)

3. **Black Overlay Text in Components**
   - BannerInlineEditor ([BannerInlineEditor.tsx:118-148](app/shared/components/BannerInlineEditor.tsx#L118-L148))
   - BannerSelector ([BannerSelector.tsx:158](app/shared/components/BannerSelector.tsx#L158))
   - Uses: `bg-black/60 text-white`
   - **Reason:** High contrast overlays on images require fixed white text
   - **Status:** Intentional, correct usage

### Minor Inconsistencies (Low Priority)

These inconsistencies exist but don't significantly impact the user experience:

1. **Mixed Spacing Values**
   - Location: Various files (groups/page.tsx, wishlists/page.tsx)
   - Issue: Inconsistent use of `gap-2`, `gap-3`, `gap-4`, `gap-6`, `gap-10`, `py-4`, `py-5`
   - **Recommendation:** Gradually standardize to spacing scale in STYLING_GUIDE.md
   - **Priority:** Low - address during component refactors

2. **Inconsistent Border Radius**
   - Location: Various files
   - Issue: Uses `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-3xl`
   - **Recommendation:** Standardize to 3-tier system (md/lg/xl)
   - **Priority:** Low - address during component refactors

3. **Inconsistent Shadow Usage**
   - Location: Various files
   - Issue: No clear pattern for when to use `shadow-sm` vs `shadow-md` vs `shadow-lg`
   - **Recommendation:** Follow shadow hierarchy in STYLING_GUIDE.md
   - **Priority:** Low - address during component refactors

4. **Font Weight Inconsistencies**
   - Location: Various button components
   - Issue: Same element types using different weights (semibold vs bold vs black)
   - **Recommendation:** Standardize button text to `font-semibold`, headings to `font-bold`/`font-black`
   - **Priority:** Low - address during component refactors

### Fixed Violations

These violations have been corrected:

1. ✅ **ShadCN Color Classes** - Fixed 2025-01-20
   - Fixed: `border-border` → `border-base-300` in wishlists/[id]/page.tsx
   - Fixed: `border-l-border` → `border-l-base-300` in notifications/page.tsx

2. ✅ **Hard-coded White Text** - Fixed 2025-01-20
   - Fixed: Navigation component text colors to use `text-primary-content`
   - Fixed: Dashboard button to use `text-primary-content`
   - Fixed: EventCard button to use `text-info-content`
   - Fixed: GroupsCardContent button to use `text-secondary-content`
   - Fixed: LogoWithCursor to use `text-primary-content`
   - Fixed: ActivityItem to use semantic content colors

3. ✅ **Custom Tab Implementation** - Fixed 2025-01-20
   - Refactored: wishlists/page.tsx tabs to use daisyUI `tabs tabs-border` classes

4. ✅ **Custom Button Without Variant** - Fixed 2025-01-20
   - Refactored: Dashboard Profile button to use `variant="outline"` with `btn-accent`
