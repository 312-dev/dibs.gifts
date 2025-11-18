# Adams Family Wishlist - Session Rules

## Quick Start

**At session start, ask user:**
1. Which feature/area are we working on today?
2. Commit tag prefix? (e.g., `[wishlists]`, `[ui]`, `[groups]`)

**Then read:** [.claude/rules/STANDARDS.md](.claude/rules/STANDARDS.md) for tech patterns

---

## Commit Format

Use session tag prefix for ALL commits:

```
[tag] Brief description

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude <noreply@anthropic.com>
```

---

## Chrome MCP Validation

**After every UI change:**
1. Navigate: `chrome_navigate({ url: "...", width: 1920, height: 1080 })`
2. Test: click, fill, screenshot
3. Check console: `chrome_console()` (goal: zero errors)
4. Test mobile: Navigate with `width: 375, height: 667`
5. **If login required:** STOP, wait for user to authenticate

**UI Component Checklist:**
- ✅ All components use Mantine (check imports)
- ✅ Use `@/shared/ui` wrappers for themed components (Button, Card, Input)
- ✅ Use direct `@mantine/core` for layout primitives (Grid, Center, Flex)
- ✅ Confirm modals use `modals.openConfirmModal()` (never `window.confirm`)
- ✅ Mobile responsive (test at 375px width)

---

## Reference Files

- **Tech patterns:** [.claude/rules/STANDARDS.md](.claude/rules/STANDARDS.md)
- **Full details (only if needed):** [.claude/rules/reference/](reference/)

---

## Guidelines Updates

If user requests design changes, ask: "Update STANDARDS.md with this change?" and commit if yes.
