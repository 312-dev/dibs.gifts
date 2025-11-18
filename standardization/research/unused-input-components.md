# Unused Input Components

**Finding:** The `app/shared/ui` directory contains what appear to be unused or obsolete input component files.

**Files Involved:**
- `app/shared/ui/input-mantine.tsx`
- `app/shared/ui/textarea-mantine.tsx`
- `app/shared/ui/index.ts`

**Description:**
The `app/shared/ui` directory contains `input-mantine.tsx` and `textarea-mantine.tsx`. However, the main `index.ts` file for this directory exports components from `input.tsx` and `textarea.tsx`.

This suggests that the `-mantine` suffixed files are likely older versions or experiments that are no longer in use.

**Impact:**
These files add clutter to the codebase and can cause confusion for developers who may not know which component to use or modify.

**Recommendation:**
Verify that `input-mantine.tsx` and `textarea-mantine.tsx` are not being used anywhere in the project. If they are confirmed to be obsolete, they should be deleted to keep the `shared/ui` directory clean and maintainable.
