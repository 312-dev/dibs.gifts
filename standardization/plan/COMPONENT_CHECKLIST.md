# Component Migration Checklist

Use this checklist to track progress during the Mantine to daisyUI migration.

---

## Phase 1: Foundation & Setup

- [ ] Install daisyUI
- [ ] Install react-hot-toast
- [ ] Install react-day-picker
- [ ] Configure tailwind.config.js with daisyUI plugin
- [ ] Map oklch colors to daisyUI themes (light + dark)
- [ ] Update globals.css (remove Mantine imports)
- [ ] Create ToastProvider component
- [ ] Update app/layout.tsx (remove MantineProvider)
- [ ] Delete Mantine ThemeProvider file
- [ ] Validate: Dev server runs without errors
- [ ] Validate: Dark mode toggle works

---

## Phase 2: Core Layout Components

### Stack (`app/shared/ui/stack.tsx`)
- [ ] Remove Mantine import
- [ ] Implement with Tailwind flex utilities
- [ ] Add gap/align/justify prop mapping
- [ ] Test: Dashboard layout
- [ ] Test: Form layouts

### Group (`app/shared/ui/group.tsx`)
- [ ] Remove Mantine import
- [ ] Implement with Tailwind flex utilities
- [ ] Add gap/align/justify/wrap prop mapping
- [ ] Test: Button groups
- [ ] Test: Horizontal layouts

### Divider (`app/shared/ui/divider.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI divider component
- [ ] Add label support
- [ ] Test: Section dividers
- [ ] Test: Vertical dividers

### Text (`app/shared/ui/text.tsx`)
- [ ] Remove Mantine import
- [ ] Implement with Tailwind text utilities
- [ ] Add size/weight/variant prop mapping
- [ ] Test: Typography variants
- [ ] Test: Color variants

---

## Phase 3: Core Interactive Components

### Button (`app/shared/ui/button.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI btn component
- [ ] Preserve 3D shadow effects
- [ ] Add variant mapping (default, destructive, outline, secondary, ghost, link)
- [ ] Add size mapping (default, sm, lg, icon)
- [ ] Keep asChild prop with Radix Slot
- [ ] Test: All button variants
- [ ] Test: Hover/active states
- [ ] Test: 3D shadow animation

### Badge (`app/shared/ui/badge.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI badge component
- [ ] Add variant mapping (default, secondary, destructive, outline, success, primary, warning, info)
- [ ] Add size mapping (default, sm, lg)
- [ ] Keep uppercase bold styling
- [ ] Test: All badge variants
- [ ] Test: Badge in context (groups, events)

### Avatar (`app/shared/ui/avatar.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI avatar component
- [ ] Add size mapping (default, sm, lg, xl, xxl)
- [ ] Implement fallback logic
- [ ] Add border and shadow
- [ ] Test: Image avatars
- [ ] Test: Fallback text
- [ ] Test: Error handling

### Checkbox (`app/shared/ui/checkbox.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI checkbox component
- [ ] Add onCheckedChange prop for React Hook Form
- [ ] Keep lucide-react Check icon (if needed)
- [ ] Test: Standalone checkbox
- [ ] Test: Form integration
- [ ] Test: Checked/unchecked states

### Radio (`app/shared/ui/radio.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI radio component
- [ ] Create RadioGroup helper component
- [ ] Add orientation support (horizontal/vertical)
- [ ] Test: Radio groups
- [ ] Test: Form integration
- [ ] Test: Selected states

---

## Phase 4: Form Components

### Input (`app/shared/ui/input.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI input component
- [ ] Add size mapping (sm, default, lg)
- [ ] Add variant mapping (default, error, success)
- [ ] Ensure font size consistency
- [ ] Test: Text input
- [ ] Test: Email input
- [ ] Test: Password input
- [ ] Test: Error states
- [ ] Test: Success states

### Textarea (`app/shared/ui/textarea.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI textarea component
- [ ] Add size mapping (sm, default, lg)
- [ ] Add variant mapping (default, error, success)
- [ ] Add minRows prop (default: 3)
- [ ] Test: Textarea resize
- [ ] Test: Error states
- [ ] Test: Multi-line content

### Select (`app/shared/ui/select.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI select component
- [ ] Add ChevronDown icon from lucide-react
- [ ] Add options prop helper
- [ ] Test: Dropdown rendering
- [ ] Test: Option selection
- [ ] Test: Form integration

### Label (`app/shared/ui/label.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI label component
- [ ] Keep simple HTML label wrapper
- [ ] Test: Label association
- [ ] Test: Required indicator

### FormField (`app/shared/ui/form-field.tsx`) - NEW COMPONENT
- [ ] Create FormField wrapper component
- [ ] Add label prop
- [ ] Add description prop
- [ ] Add error prop
- [ ] Add required prop
- [ ] Use daisyUI form-control
- [ ] Test: Complete form field with label/description/error
- [ ] Test: Required indicator
- [ ] Test: React Hook Form integration
- [ ] Refactor existing forms to use FormField

---

## Phase 5: Card, Modal, Complex Components

### Card (`app/shared/ui/card.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI card component
- [ ] Preserve hover lift animation
- [ ] Create CardHeader sub-component
- [ ] Create CardTitle sub-component
- [ ] Create CardDescription sub-component
- [ ] Create CardContent sub-component
- [ ] Create CardFooter sub-component
- [ ] Test: Card hover effect
- [ ] Test: All card sub-components

### Modal (`app/shared/ui/modal.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI modal component
- [ ] Add size mapping (sm, md, lg, xl)
- [ ] Add X close button with lucide-react
- [ ] Implement overlay backdrop
- [ ] Handle body scroll lock
- [ ] Create ModalHeader sub-component
- [ ] Create ModalTitle sub-component
- [ ] Create ModalDescription sub-component
- [ ] Create ModalFooter sub-component
- [ ] Test: Modal open/close
- [ ] Test: Backdrop click to close
- [ ] Test: All sizes

### ConfirmModal (`app/shared/ui/confirm-modal.tsx`) - NEW COMPONENT
- [ ] Create ConfirmModal component
- [ ] Add title prop
- [ ] Add message/children prop
- [ ] Add confirmLabel prop
- [ ] Add cancelLabel prop
- [ ] Add confirmVariant prop (default, destructive)
- [ ] Add loading state
- [ ] Test: Confirm action
- [ ] Test: Cancel action
- [ ] Test: Loading state

### useConfirmModal Hook (`app/shared/hooks/useConfirmModal.tsx`) - NEW HOOK
- [ ] Create useConfirmModal hook
- [ ] Implement openConfirmModal function
- [ ] Implement closeConfirmModal function
- [ ] Manage modal state
- [ ] Test: Hook API
- [ ] Test: Multiple modals

### Tooltip (`app/shared/ui/tooltip.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI tooltip component
- [ ] Add position mapping (top, bottom, left, right)
- [ ] Add data-tip attribute
- [ ] Test: All positions
- [ ] Test: Tooltip visibility on hover

### Skeleton (`app/shared/ui/skeleton.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI skeleton component
- [ ] Add width/height props
- [ ] Add circle prop
- [ ] Test: Rectangle skeleton
- [ ] Test: Circle skeleton
- [ ] Test: Custom dimensions

---

## Phase 6: Notifications & Remaining Components

### Toast Utility (`app/shared/lib/toast.ts`) - NEW UTILITY
- [ ] Create showNotification function
- [ ] Wrap react-hot-toast
- [ ] Add title/message/color props
- [ ] Export notifications object for backward compatibility
- [ ] Test: Success toast
- [ ] Test: Error toast
- [ ] Test: Info toast
- [ ] Test: Warning toast

### Update All notification.show() Calls
- [ ] app/dashboard/page.tsx
- [ ] app/wishlists/page.tsx
- [ ] app/wishlists/[id]/page.tsx
- [ ] app/groups/page.tsx
- [ ] app/groups/[id]/page.tsx
- [ ] app/groups/[id]/settings/page.tsx
- [ ] app/events/[id]/page.tsx
- [ ] app/account/page.tsx
- [ ] app/profile/[id]/page.tsx
- [ ] Onboarding components
- [ ] Shared components (InviteMembersDialog, etc.)

### Update All modals.openConfirmModal() Calls
- [ ] app/wishlists/page.tsx
- [ ] app/wishlists/[id]/page.tsx
- [ ] app/groups/page.tsx
- [ ] app/groups/[id]/page.tsx
- [ ] app/groups/[id]/settings/page.tsx
- [ ] app/events/[id]/page.tsx
- [ ] Shared components (GroupSettings, etc.)

### Progress (`app/shared/ui/progress.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI progress component
- [ ] Add variant mapping (default, primary, secondary, success, error)
- [ ] Test: Progress values
- [ ] Test: Variants

### Loader (`app/shared/ui/loader.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI loading component
- [ ] Add size mapping (xs, sm, md, lg)
- [ ] Add variant mapping (spinner, dots, ring, ball, bars, infinity)
- [ ] Test: All variants
- [ ] Test: All sizes

### Switch (`app/shared/ui/switch.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI toggle component
- [ ] Add onCheckedChange prop
- [ ] Test: Toggle on/off
- [ ] Test: Form integration

### Tabs (`app/shared/ui/tabs.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI tabs component
- [ ] Create context-based API
- [ ] Create Tabs wrapper component
- [ ] Create TabsList component
- [ ] Create TabsTab component
- [ ] Create TabsPanel component
- [ ] Test: Tab navigation
- [ ] Test: Active tab state
- [ ] Test: Panel switching

### Menu (`app/shared/ui/menu.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI menu component
- [ ] Create Menu component
- [ ] Create MenuItem component
- [ ] Create MenuLabel component
- [ ] Create MenuDivider component
- [ ] Test: Menu rendering
- [ ] Test: Menu items

### Popover (`app/shared/ui/popover.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI dropdown component
- [ ] Add position mapping (top, bottom, left, right)
- [ ] Test: Popover positioning
- [ ] Test: Content rendering

---

## Phase 7: Complex Components & Cleanup

### DateRangePicker (`app/shared/ui/date-range-picker.tsx`)
- [ ] Remove @mantine/dates import
- [ ] Install react-day-picker
- [ ] Implement with DayPicker component
- [ ] Add range mode
- [ ] Add Calendar icon from lucide-react
- [ ] Use Popover for dropdown
- [ ] Format dates with date-fns
- [ ] Test: Date selection
- [ ] Test: Range selection
- [ ] Test: Display format

### AvatarStack (`app/shared/ui/avatar-stack.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI avatar-group
- [ ] Add max prop for overflow
- [ ] Add size prop
- [ ] Show "+N" for remaining avatars
- [ ] Test: Multiple avatars
- [ ] Test: Overflow display

### Empty (`app/shared/ui/empty.tsx`)
- [ ] Remove Mantine import
- [ ] Implement with Tailwind utilities
- [ ] Add title prop
- [ ] Add description prop
- [ ] Add icon prop
- [ ] Add action prop
- [ ] Test: Empty states

### SaveIndicator (`app/shared/ui/save-indicator.tsx`)
- [ ] Remove Mantine import
- [ ] Implement with Tailwind utilities
- [ ] Add status prop (idle, saving, saved, error)
- [ ] Use lucide-react icons (Check, Loader2)
- [ ] Test: All status states

### FloatingSaveIndicator (`app/shared/ui/floating-save-indicator.tsx`)
- [ ] Remove Mantine import
- [ ] Use SaveIndicator component
- [ ] Add fixed positioning
- [ ] Add daisyUI card styling
- [ ] Test: Floating position

### ActionIcon (`app/shared/ui/action-icon.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI btn-square component
- [ ] Add variant mapping (default, ghost, outline)
- [ ] Add size mapping (sm, md, lg)
- [ ] Test: Icon buttons
- [ ] Test: Hover states

### Image (`app/shared/ui/image.tsx`)
- [ ] Remove Mantine import
- [ ] Implement with HTML img tag
- [ ] Add fallback prop
- [ ] Add error handling
- [ ] Test: Image loading
- [ ] Test: Error fallback

### FileButton (`app/shared/ui/file-button.tsx`)
- [ ] Remove Mantine import
- [ ] Use Button component + hidden input
- [ ] Add accept prop
- [ ] Add multiple prop
- [ ] Add onChange handler
- [ ] Test: File selection
- [ ] Test: Multiple files

### Slider (`app/shared/ui/slider.tsx`)
- [ ] Remove Mantine import
- [ ] Use daisyUI range component
- [ ] Add variant mapping (primary, secondary, accent)
- [ ] Test: Value changes
- [ ] Test: Min/max range

### Update shared/ui/index.ts
- [ ] Verify all components are exported
- [ ] Remove obsolete exports
- [ ] Add new component exports (ConfirmModal, FormField, etc.)

### Delete Obsolete Files
- [ ] Delete app/shared/ui/input-mantine.tsx
- [ ] Delete app/shared/ui/textarea-mantine.tsx
- [ ] Delete app/shared/ui/label-mantine.tsx
- [ ] Delete app/lib/theme/ThemeProvider.tsx (if Mantine-specific)

### Remove Mantine Dependencies
- [ ] Uninstall @mantine/core
- [ ] Uninstall @mantine/dates
- [ ] Uninstall @mantine/form
- [ ] Uninstall @mantine/hooks
- [ ] Uninstall @mantine/modals
- [ ] Uninstall @mantine/notifications
- [ ] Run npm install to clean up

### Search for Remaining Mantine Imports
- [ ] Search: `from '@mantine/core'`
- [ ] Search: `from '@mantine/dates'`
- [ ] Search: `from '@mantine/form'`
- [ ] Search: `from '@mantine/hooks'`
- [ ] Search: `from '@mantine/modals'`
- [ ] Search: `from '@mantine/notifications'`
- [ ] Fix any remaining imports

---

## Comprehensive Testing

### Authentication
- [ ] Sign in page renders
- [ ] Email verification page renders
- [ ] Error page renders
- [ ] Auth flow works end-to-end

### Dashboard
- [ ] Dashboard loads
- [ ] Welcome banner displays
- [ ] Quick actions work
- [ ] All cards render
- [ ] Hover effects work

### Wishlists
- [ ] Wishlist list page loads
- [ ] Create wishlist modal works
- [ ] Create wishlist action works
- [ ] Wishlist detail page loads
- [ ] Add item works
- [ ] Edit item works
- [ ] Delete item confirmation works
- [ ] Filter wishlists works
- [ ] All toasts display correctly

### Groups
- [ ] Group list page loads
- [ ] Create group modal works
- [ ] Create group action works
- [ ] Join group dialog works
- [ ] Group detail page loads
- [ ] Invite members dialog works
- [ ] Group settings page loads
- [ ] Manage members works
- [ ] Leave group confirmation works
- [ ] All toasts display correctly

### Events
- [ ] Event detail page loads
- [ ] Event creation works
- [ ] Event cards render
- [ ] Countdown displays

### Profile & Account
- [ ] Profile page loads
- [ ] Account settings page loads
- [ ] Avatar upload works
- [ ] Banner selection works
- [ ] Save indicators work

### Onboarding
- [ ] Welcome step renders
- [ ] Profile setup step renders
- [ ] Shipping address step renders
- [ ] Completion step renders
- [ ] Navigation between steps works
- [ ] Form validation works

### Dark Mode
- [ ] Toggle theme works
- [ ] All components render in dark mode
- [ ] Colors are correct in dark mode
- [ ] No FOUC (flash of unstyled content)

### Forms
- [ ] All input types work
- [ ] Textarea works
- [ ] Select dropdowns work
- [ ] Checkboxes work
- [ ] Radio buttons work
- [ ] Form validation displays errors
- [ ] Success states display

### Modals & Dialogs
- [ ] Standard modals open/close
- [ ] Confirm modals work
- [ ] Modal sizes render correctly
- [ ] Backdrop closes modal

### Notifications
- [ ] Success toasts display
- [ ] Error toasts display
- [ ] Info toasts display
- [ ] Warning toasts display
- [ ] Toasts dismiss automatically
- [ ] Toast position is correct

### Performance
- [ ] Run production build: `npm run build`
- [ ] Check bundle size
- [ ] Compare with pre-migration bundle
- [ ] Lighthouse score check

### Console
- [ ] No errors in console
- [ ] No warnings in console
- [ ] No Mantine-related messages

---

## Final Verification

- [ ] All 38 UI components migrated
- [ ] Zero Mantine dependencies in package.json
- [ ] Zero Mantine imports in codebase
- [ ] All obsolete files deleted
- [ ] Production build succeeds
- [ ] All BrowserMCP tests passing
- [ ] Dark mode fully functional
- [ ] Custom animations preserved
- [ ] No legacy/fallback code
- [ ] Documentation updated

---

## Celebration

- [ ] 🎉 Migration complete!
- [ ] 🎉 Commit final changes
- [ ] 🎉 Create pull request
- [ ] 🎉 Deploy to production

---

**Note:** Check off items as you complete them. Each phase should be committed separately with the `[migration]` tag.
