# Mantine to daisyUI Migration Plan

This folder contains the complete migration plan for transitioning the Adams Family Wishlist from Mantine v8 + Tailwind CSS v4 to daisyUI.

---

## 📚 Documentation Files

### 1. [MANTINE_TO_DAISYUI_MIGRATION.md](./MANTINE_TO_DAISYUI_MIGRATION.md)
**The Main Plan** - Complete, detailed migration guide broken into 7 phases.

- Executive summary
- Current state analysis
- Phase-by-phase migration steps
- Complete code examples for every component
- Testing procedures
- Validation criteria
- Timeline estimates

**Read this first for the full picture.**

---

### 2. [MIGRATION_SUMMARY.md](./MIGRATION_SUMMARY.md)
**Quick Overview** - High-level summary of the migration.

- Quick stats
- Phase summaries
- Key decisions
- Critical replacements
- Success criteria
- Benefits

**Read this for a quick understanding.**

---

### 3. [COMPONENT_CHECKLIST.md](./COMPONENT_CHECKLIST.md)
**Progress Tracker** - Detailed checklist for tracking migration progress.

- Component-by-component tasks
- Phase-by-phase checkboxes
- Testing checklist
- Final verification steps

**Use this while executing the migration.**

---

### 4. [QUICK_REFERENCE.md](./QUICK_REFERENCE.md)
**Developer Guide** - Quick reference for common patterns and replacements.

- Before/after code examples
- Component pattern changes
- Prop mappings
- Color/variant mappings
- Common gotchas

**Keep this open while coding.**

---

## 🚀 Getting Started

### Step 1: Read the Plan
Start with [MIGRATION_SUMMARY.md](./MIGRATION_SUMMARY.md) to understand the scope, then read the full [MANTINE_TO_DAISYUI_MIGRATION.md](./MANTINE_TO_DAISYUI_MIGRATION.md) plan.

### Step 2: Prepare Your Environment
```bash
# Create a feature branch
git checkout -b migration/mantine-to-daisyui

# Navigate to app directory
cd app
```

### Step 3: Execute Phase by Phase
Follow the phases in order:

1. **Phase 1:** Foundation & Setup (2 hours)
2. **Phase 2:** Core Layout Components (1 hour)
3. **Phase 3:** Core Interactive Components (3 hours)
4. **Phase 4:** Form Components (2 hours)
5. **Phase 5:** Card, Modal, Complex Components (4 hours)
6. **Phase 6:** Notifications & Remaining Components (3 hours)
7. **Phase 7:** Complex Components & Cleanup (5 hours)

### Step 4: Test Thoroughly
Use BrowserMCP to validate after each phase. See the testing section in the main plan.

### Step 5: Commit and Deploy
Each phase should be committed separately with the `[migration]` tag prefix.

---

## 📊 Migration Scope

### Components to Migrate (38 Total)

**Layout Components:**
- Stack, Group, Divider, Text

**Interactive Components:**
- Button, Badge, Avatar, Checkbox, Radio

**Form Components:**
- Input, Textarea, Select, Label, FormField (new)

**Complex Components:**
- Card, Modal, ConfirmModal (new), Tooltip, Skeleton

**Utility Components:**
- Progress, Loader, Switch, Tabs, Menu, Popover

**Advanced Components:**
- DateRangePicker, AvatarStack, Empty, SaveIndicator, FloatingSaveIndicator

**Action Components:**
- ActionIcon, Image, FileButton, Slider

---

## 🎯 Key Goals

1. **Complete Removal:** Zero Mantine code remaining
2. **No Legacy:** No fallback or compatibility code
3. **Feature Parity:** All functionality preserved
4. **Performance:** Smaller bundle size
5. **Maintainability:** Cleaner, more consistent codebase

---

## 📦 Dependencies

### To Remove (6 packages)
- @mantine/core
- @mantine/dates
- @mantine/form
- @mantine/hooks
- @mantine/modals
- @mantine/notifications

### To Add (3 packages)
- daisyui
- react-hot-toast
- react-day-picker

---

## 🎨 Design Preservation

### Custom Colors
The unique oklch color palette is fully preserved:
- Light mode: Warm coral, rich purple, vibrant blue
- Dark mode: Hot pink, vibrant blue, bright cyan

### Custom Fonts
- Body: Nunito (1.25rem base)
- Headings: Poppins

### Custom Effects
- 3D button shadows with hover/active states
- Card hover lift animation
- Smooth transitions

---

## ✅ Testing Strategy

### BrowserMCP Validation
After each phase:
1. Navigate to affected pages
2. Test interactions
3. Screenshot proof
4. Console check (0 errors)
5. Dark mode verification

### Manual Testing
- Authentication flows
- CRUD operations
- Form submissions
- Modal interactions
- Notifications
- Theme toggling

---

## 🔧 Tools & Resources

### Documentation
- [daisyUI Components](https://daisyui.com/components/)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [react-hot-toast Docs](https://react-hot-toast.com/)
- [react-day-picker Docs](https://react-day-picker.js.org/)

### Testing
- BrowserMCP for automated UI testing
- Chrome DevTools for manual testing
- Lighthouse for performance

---

## 📝 Commit Strategy

### Commit Format
```
[migration] Phase N: Description

- Specific changes made
- Components migrated
- Tests performed

Validation:
✅ BrowserMCP screenshot tests passed
✅ Console errors: 0
✅ Dark mode verified
```

### Example Commits
```
[migration] Phase 1: Foundation and setup

- Installed daisyUI, react-hot-toast, react-day-picker
- Configured Tailwind with daisyUI plugin
- Mapped oklch colors to daisyUI themes
- Created ToastProvider component
- Removed MantineProvider from layout

Validation:
✅ Dev server runs without errors
✅ Dark mode toggle functional
✅ No console warnings
```

---

## 🚨 Common Pitfalls

1. **Input size prop:** Use `inputSize` not `size` to avoid HTML attribute conflict
2. **Modal backdrop:** Remember to add explicit backdrop div
3. **Checkbox onChange:** Add `onCheckedChange` for React Hook Form
4. **Dynamic classes:** Avoid template literals in className
5. **Form errors:** Use FormField component for consistent error display

See [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) for more gotchas.

---

## 🎉 Success Metrics

Upon completion:
- ✅ 0 Mantine dependencies
- ✅ 0 console errors
- ✅ 100% feature parity
- ✅ ~200KB bundle reduction
- ✅ All tests passing
- ✅ Dark mode working
- ✅ No legacy code

---

## 📞 Need Help?

If you encounter issues during migration:

1. Check the [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) for common patterns
2. Review the specific phase in [MANTINE_TO_DAISYUI_MIGRATION.md](./MANTINE_TO_DAISYUI_MIGRATION.md)
3. Search daisyUI documentation
4. Check the component checklist for testing steps

---

## 📈 Progress Tracking

Use [COMPONENT_CHECKLIST.md](./COMPONENT_CHECKLIST.md) to track your progress. Check off items as you complete them.

**Tip:** Print or keep the checklist open in a separate window while working through the migration.

---

## 🏁 Completion

Once all phases are complete:

1. ✅ Verify all checklist items
2. ✅ Run full BrowserMCP test suite
3. ✅ Check production build
4. ✅ Review bundle size
5. ✅ Commit final changes
6. ✅ Create pull request
7. 🎉 Deploy to production!

---

**Ready to begin?** Start with [MIGRATION_SUMMARY.md](./MIGRATION_SUMMARY.md) and then dive into [MANTINE_TO_DAISYUI_MIGRATION.md](./MANTINE_TO_DAISYUI_MIGRATION.md)!

**Good luck! 🚀**
