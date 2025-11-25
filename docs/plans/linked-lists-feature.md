# Linked Lists Feature Plan

## Overview

This feature allows wishlist owners to link other wishlists to their own, creating an "extension" that displays items from linked lists below their own items. This enables users to pull in items from multiple lists (e.g., an Amazon wishlist they've imported, a separate "big ticket items" list, etc.) into a single unified view.

---

## User Experience

### Visual Design

```
┌─────────────────────────────────────────────────────┐
│  [HIGH PRIORITY ITEMS]                              │
│  ├─ Item 1                                          │
│  └─ Item 2                                          │
│                                                     │
│  [MEDIUM PRIORITY ITEMS]                            │
│  ├─ Item 3                                          │
│  └─ Item 4                                          │
│                                                     │
│  [LOW PRIORITY ITEMS]                               │
│  └─ Item 5                                          │
│                                                     │
│  ─────────── 🔗 ───────────                         │
│                                                     │
│  ┌─ From: "My Amazon List" ──────────── [Unlink] ─┐ │
│  │  ├─ Linked Item A                              │ │
│  │  └─ Linked Item B                              │ │
│  └────────────────────────────────────────────────┘ │
│                                                     │
│  ┌─ From: "Tech Gadgets" ────────────── [Unlink] ─┐ │
│  │  └─ Linked Item C                              │ │
│  └────────────────────────────────────────────────┘ │
│                                                     │
│  ─────────── 🔗 ───────────                         │
│  [+ Link another list]                              │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### Key Behaviors

1. **Link Prompt**: Below items, show "─── 🔗 ───" divider with "Link another list" button when:
   - User is the wishlist owner
   - User has other wishlists that aren't already linked

2. **Linked Section**: Each linked list appears in its own labeled container showing:
   - Source list name (clickable to navigate to original)
   - "Unlink" button (owner only)
   - All items from that list with a visual indicator they're from a linked list

3. **Activity Attribution**: All dibs, comments, and activities on linked items:
   - Belong to the **source list**, not the parent
   - Are tracked/notified through the source list's context
   - Appear in the source list's activity feed

---

## Data Model

### New Entity: `WishlistLink`

```typescript
// /app/entities/wishlist/WishlistLink.entity.ts
@Entity()
export class WishlistLink {
  @PrimaryKey({ type: 'uuid', defaultRaw: 'gen_random_uuid()' })
  id!: string;

  // The wishlist that is displaying the linked content
  @ManyToOne(() => Wishlist, { nullable: false })
  parentWishlist!: Wishlist;

  // The wishlist whose items are being pulled in
  @ManyToOne(() => Wishlist, { nullable: false })
  linkedWishlist!: Wishlist;

  // Order of linked lists (for consistent display)
  @Property({ type: 'int', default: 0 })
  sortOrder!: number;

  @Property({ type: 'timestamptz', defaultRaw: 'now()' })
  createdAt!: Date;
}
```

### Entity Relationships

```typescript
// Update Wishlist.entity.ts
@Entity()
export class Wishlist {
  // ... existing fields ...

  // Wishlists linked TO this one (this list displays their items)
  @OneToMany(() => WishlistLink, (link) => link.parentWishlist)
  linkedLists = new Collection<WishlistLink>(this);

  // Wishlists this one is linked FROM (this list's items appear elsewhere)
  @OneToMany(() => WishlistLink, (link) => link.linkedWishlist)
  linkedFrom = new Collection<WishlistLink>(this);
}
```

### Constraints

- A wishlist cannot link to itself (check in mutation)
- A wishlist cannot link the same list twice (unique constraint on parentWishlist + linkedWishlist)
- Circular linking is allowed (A links B, B links A - they're independent views)
- Only the owner can link/unlink lists

---

## API Design

### New tRPC Endpoints

```typescript
// /app/lib/trpc/routers/wishlistLink.ts

export const wishlistLinkRouter = router({
  // Get all linked lists for a wishlist (with items)
  getLinkedLists: publicProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      // Returns linked wishlists with their items
      // Filters based on viewer's group access (see Privacy section)
    }),

  // Get available lists to link (user's other wishlists not already linked)
  getAvailableToLink: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      // Returns user's wishlists that:
      // - Are not the current wishlist
      // - Are not already linked to this wishlist
      // - Are owned by the current user
    }),

  // Link a wishlist
  linkWishlist: protectedProcedure
    .input(z.object({
      parentWishlistId: z.string().uuid(),
      linkedWishlistId: z.string().uuid(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Verify ownership of parent wishlist
      // Verify ownership of linked wishlist
      // Create WishlistLink
    }),

  // Unlink a wishlist
  unlinkWishlist: protectedProcedure
    .input(z.object({ linkId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      // Verify ownership of parent wishlist
      // Delete WishlistLink
    }),

  // Reorder linked lists
  reorderLinkedLists: protectedProcedure
    .input(z.object({
      parentWishlistId: z.string().uuid(),
      orderedLinkIds: z.array(z.string().uuid()),
    }))
    .mutation(async ({ ctx, input }) => {
      // Update sortOrder for each link
    }),
});
```

---

## Privacy & Access Control

### Core Principle

**Linked items inherit their source list's access rules, NOT the parent list's rules.**

### Visibility Rules

1. **Viewer sees parent list**: They can see the linked sections exist
2. **Viewer sees linked list items**: Only if they have access to the linked list through:
   - Being in a mutual group with the owner
   - Having a share token for the linked list
   - The linked list being PUBLIC

3. **Non-accessible linked lists**: Show placeholder:
   ```
   ┌─ From: "Private List" ────────────────────────────┐
   │  🔒 Items from this list are not visible to you   │
   └───────────────────────────────────────────────────┘
   ```

### Group Dibs Access

When a linked list's item has a group dib:

```typescript
// Determine if viewer can interact with the group dib
const canInteractWithGroupDib = (viewer: User, groupDib: Dib, linkedWishlist: Wishlist) => {
  // Get the group that initiated the group dib
  const dibGroup = groupDib.group;

  // Check if viewer is in that group
  const viewerInDibGroup = await em.findOne(GroupMembership, {
    user: viewer,
    group: dibGroup,
  });

  return !!viewerInDibGroup;
};
```

**UI Behavior for non-mutual group dibs:**
- Show that item has a group dib (grayed out indicator)
- Show participant count but not names
- Disable "Join Group Dib" button
- Show tooltip: "This group dib is managed by a group you're not in"

### Activity/Comment Visibility

Comments and activities from users in non-mutual groups should be hidden:

```typescript
// When loading comments for linked items
const filterCommentsForLinkedItem = (
  comments: Comment[],
  viewer: User,
  viewerGroups: Set<string>  // Group IDs viewer is member of
) => {
  return comments.filter((comment) => {
    // Comment's group context
    const commentGroupId = comment.group.id;

    // If viewer is in the comment's group, show it
    if (viewerGroups.has(commentGroupId)) return true;

    // If comment is visible to owner and viewer is owner, show it
    if (comment.visibleToOwner && viewer.id === linkedWishlist.owner.id) return true;

    // Otherwise, hide it
    return false;
  });
};
```

---

## Implementation Plan

### Phase 1: Database & Entity Setup

1. **Create Migration**
   - Add `wishlist_link` table
   - Add indexes on `parent_wishlist_id` and `linked_wishlist_id`
   - Add unique constraint on (parent_wishlist_id, linked_wishlist_id)

2. **Create Entity**
   - Create `WishlistLink.entity.ts`
   - Update `Wishlist.entity.ts` with new relations

### Phase 2: API Layer

1. **Create Router**
   - Implement `wishlistLinkRouter` with all endpoints
   - Add to main router

2. **Update Existing Endpoints**
   - Update `wishlist.getById` to include linked list metadata
   - Update `item.listByWishlist` to optionally include linked items

### Phase 3: Frontend - Basic Linking

1. **Link Divider Component**
   - Create `WishlistLinkDivider.tsx`
   - Show link icon divider after items
   - "Link another list" button (owner only)

2. **Link Selection Modal**
   - Create `LinkWishlistModal.tsx`
   - Show available wishlists to link
   - Handle selection and linking

3. **Linked Section Display**
   - Create `LinkedWishlistSection.tsx`
   - Display linked list header with unlink button
   - Render linked items with visual distinction

### Phase 4: Frontend - Item Display

1. **Linked Item Cards**
   - Create `LinkedItemCard.tsx` (variant of existing item card)
   - Visual indicator for "from linked list"
   - Maintains all dib/comment functionality

2. **Activity Attribution**
   - Ensure all activities route to source list
   - Update notification contexts

### Phase 5: Privacy Implementation

1. **Group Dib Access Control**
   - Implement mutual group check
   - Disable non-accessible group dib interactions
   - Add appropriate UI feedback

2. **Comment Filtering**
   - Filter comments by group membership
   - Hide activities from non-mutual groups

### Phase 6: Polish & Edge Cases

1. **Empty States**
   - No available lists to link
   - Linked list has no items
   - Linked list was deleted

2. **Reordering**
   - Drag-and-drop linked sections (optional)

3. **Performance**
   - Batch load linked items
   - Optimize queries

---

## Component Structure

```
/app/shared/components/
├── wishlist/
│   ├── WishlistLinkDivider.tsx       # The "─── 🔗 ───" divider
│   ├── LinkWishlistModal.tsx         # Modal to select list to link
│   ├── LinkedWishlistSection.tsx     # Container for linked list items
│   └── LinkedItemCard.tsx            # Item card variant for linked items
```

---

## Database Migration

```sql
-- Migration: create_wishlist_link_table

CREATE TABLE wishlist_link (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_wishlist_id UUID NOT NULL REFERENCES wishlist(id) ON DELETE CASCADE,
  linked_wishlist_id UUID NOT NULL REFERENCES wishlist(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT wishlist_link_unique UNIQUE (parent_wishlist_id, linked_wishlist_id),
  CONSTRAINT wishlist_link_no_self_link CHECK (parent_wishlist_id != linked_wishlist_id)
);

CREATE INDEX idx_wishlist_link_parent ON wishlist_link(parent_wishlist_id);
CREATE INDEX idx_wishlist_link_linked ON wishlist_link(linked_wishlist_id);
```

---

## Testing Scenarios

### Functional Tests

1. Owner can link their own lists
2. Owner can unlink lists
3. Non-owners cannot link/unlink
4. Linked items display correctly
5. Activities on linked items attribute to source list

### Privacy Tests

1. Viewer without access sees placeholder
2. Group dibs from non-mutual groups are non-interactable
3. Comments from non-mutual groups are hidden
4. Dibs still work on accessible linked items

### Edge Cases

1. Linked list gets deleted → Link removed, placeholder shown
2. Linked list visibility changes → Access re-evaluated
3. User leaves group → May lose access to linked items
4. Circular links work independently

---

## Future Considerations

- **Cross-user linking**: Allow linking to other users' public lists (read-only)
- **Link permissions**: Allow others to suggest links
- **Bulk operations**: Link multiple lists at once
- **Link preview**: Show item count before linking
