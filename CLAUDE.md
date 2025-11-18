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

## BrowserMCP Validation

Use [BrowserMCP](https://github.com/browsermcp/mcp) for all UI verification. Assume the server and extension are already connected for the active tab.

**After every UI change:**
0. **Check server:** Verify dev server is running (`lsof -ti:3000`). If not, launch from `app/` folder: `cd app && npm run dev`.
1. **Navigate once:** If user hasn't manually navigated to the relevant page in Chrome, use `browsermcp.navigate({ url: "..." })`. Otherwise, skip navigation—`npm run dev` hot-reloads automatically.
2. Exercise flows: `browsermcp.click` + `browsermcp.type`, then grab proof via `browsermcp.screenshot`.
3. Check logs: `browsermcp.console()` must be clean (0 errors, 0 warnings).
4. **If login required:** stop and request the user to authenticate.
5. Tooling sanity test (when behavior seems off): `browsermcp.run({ prompt: "Go to google.com and search for 'Browser MCP'" })`.

**UI Component Checklist:**
- ✅ All components use Mantine (check imports)
- ✅ Use `@/shared/ui` wrappers for themed components (Button, Card, Input)
- ✅ Use direct `@mantine/core` for layout primitives (Grid, Center, Flex)
- ✅ Confirm modals use `modals.openConfirmModal()` (never `window.confirm`)
- ✅ Mobile responsive (verify with Flexbox/responsive classes, no manual viewport testing needed)

---

## Reference Files

- **Tech patterns:** [.claude/rules/STANDARDS.md](.claude/rules/STANDARDS.md)
- **Full details (only if needed):** [.claude/rules/reference/](reference/)

---

## Guidelines Updates

If user requests design changes, ask: "Update STANDARDS.md with this change?" and commit if yes.
