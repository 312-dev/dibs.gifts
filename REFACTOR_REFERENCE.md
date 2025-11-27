# Refactor Reference - List Code Consolidation

This file documents interfaces, patterns, and key code snippets extracted from the wishlist page (gold standard) to guide the refactoring of shared hooks and components.

---

## 1. Reactions System

### API Types (from `reaction.ts` router)

```typescript
// Query: reaction.getSummariesForItems
type ReactionSummary = {
  summary: Record<string, number>;  // emoji -> count
  userReaction: { emoji: string; id: string } | null;
  total: number;
};

// Input
{ itemIds: string[], groupId: string }

// Output
Record<string, ReactionSummary>
```

### Available Reactions Constant

```typescript
const AVAILABLE_REACTIONS = [
  { emoji: 'thumbs-up', icon: ThumbsUp, label: 'Like' },
  { emoji: 'heart', icon: Heart, label: 'Love' },
  { emoji: 'party', icon: PartyPopper, label: 'Celebrate' },
  { emoji: 'question', icon: MessageCircleQuestion, label: 'Question' },
] as const;
```

### useItemReactions Hook Interface

```typescript
interface UseItemReactionsOptions {
  itemIds: string[];
  groupId: string | undefined;
  enabled?: boolean;
}

interface UseItemReactionsReturn {
  reactionSummaries: Record<string, ReactionSummary> | undefined;
  toggleReaction: (itemId: string, emoji: string) => Promise<void>;
  isToggling: boolean;
  availableReactions: typeof AVAILABLE_REACTIONS;
}
```

### ItemReactionBar Component Props

```typescript
interface ItemReactionBarProps {
  itemId: string;
  reactionSummary: ReactionSummary | undefined;
  onToggleReaction: (emoji: string) => void;
  isToggling?: boolean;
  disabled?: boolean;
}
```

---

## 2. Comments System

### API Types (from `comment.ts` router)

```typescript
// Query: comment.getPreviewsForItems
type CommentPreview = {
  count: number;
  latestComment: {
    id: string;
    content: string;
    createdAt: Date;
    userEffectiveDisplayName: string;
    userEffectiveAvatarUrl: string | null;
    visibleToOwner: boolean;
  } | null;
};

// Query: comment.listByItem returns
type Comment = {
  id: string;
  content: string;
  createdAt: Date;
  visibleToOwner: boolean;
  isEdited: boolean;
  isOwnComment: boolean;
  isFromOwner: boolean;
  userEffectiveDisplayName: string;
  userEffectiveAvatarUrl: string | null;
  replies: Comment[];  // Nested replies
  replyToDisplayName?: string | null;
};

// Query: comment.getUnreadCounts
// Input: { itemIds: string[], groupId: string, wishlistOwnerId?: string }
// Output: Record<string, number>
```

### useItemComments Hook Interface

```typescript
interface UseItemCommentsOptions {
  itemIds: string[];
  groupId: string | undefined;
  wishlistOwnerId?: string;
  enabled?: boolean;
}

interface ReplyTarget {
  commentId: string;
  userName: string;
  isVisible: boolean;  // If replying to visible comment, force reply visible
}

interface UseItemCommentsReturn {
  // Query data
  commentPreviews: Record<string, CommentPreview> | undefined;
  unreadCounts: Record<string, number> | undefined;
  getCommentsForItem: (itemId: string) => Comment[];

  // Expansion state
  expandedComments: Record<string, boolean>;
  toggleExpandComments: (itemId: string) => void;

  // Input state per item
  getInputText: (itemId: string) => string;
  setInputText: (itemId: string, text: string) => void;
  getShareWithOwner: (itemId: string) => boolean;
  setShareWithOwner: (itemId: string, share: boolean) => void;

  // Reply state
  getReplyTarget: (itemId: string) => ReplyTarget | null;
  startReply: (itemId: string, commentId: string, userName: string, isVisible: boolean) => void;
  cancelReply: (itemId: string) => void;

  // Edit state
  editingCommentId: string | null;
  editCommentText: string;
  startEditComment: (commentId: string, text: string) => void;
  saveEditComment: () => Promise<void>;
  cancelEditComment: () => void;

  // Actions
  submitComment: (itemId: string) => Promise<void>;
  deleteComment: (commentId: string) => Promise<void>;

  // Pagination
  getDisplayLimit: (itemId: string) => number;
  loadMoreComments: (itemId: string) => void;

  // UI feedback
  shakeCommentInput: string | null;
  hasDraftComment: boolean;  // For drag-drop blocking

  // Loading states
  isSubmitting: boolean;
  isDeleting: boolean;
}
```

### InlineCommentsSection Props

```typescript
interface InlineCommentsSectionProps {
  itemId: string;
  isExpanded: boolean;
  comments: Comment[];
  displayLimit: number;
  totalCount: number;

  // Input
  inputText: string;
  onInputChange: (text: string) => void;
  shareWithOwner: boolean;
  onShareWithOwnerChange: (share: boolean) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  shakeInput: boolean;

  // Reply
  replyTarget: ReplyTarget | null;
  onStartReply: (commentId: string, userName: string, isVisible: boolean) => void;
  onCancelReply: () => void;

  // Edit
  editingCommentId: string | null;
  editCommentText: string;
  onStartEdit: (commentId: string, text: string) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onEditTextChange: (text: string) => void;

  // Delete
  onDeleteComment: (commentId: string) => void;

  // Pagination
  onLoadMore: () => void;

  // Context
  currentUserEmail: string;
  currentUserName: string;
  currentUserAvatar: string | null;
  isWishlistOwner: boolean;
  showShareWithOwnerToggle: boolean;
}
```

---

## 3. Dib Actions

### Dib Helper Functions (pure, no state)

```typescript
// All take WishlistItem and optionally session?.user?.email

function isItemDibbed(item: WishlistItem): boolean;
function isItemFullyClaimed(item: WishlistItem): boolean;
function isItemDibbedByCurrentUser(item: WishlistItem, userEmail: string): boolean;
function isUserInGroupDib(item: WishlistItem, userEmail: string): boolean;
function isUserGroupDibInitiator(item: WishlistItem, userEmail: string): boolean;
function hasGroupDib(item: WishlistItem): boolean;
function isGroupDibEligible(item: WishlistItem): boolean;  // price > $30 or unpriced
function getGroupDibInitiator(item: WishlistItem): GroupDibInitiator | undefined;
function getGroupDibParticipantCount(item: WishlistItem): number;
function getUserShareAmount(item: WishlistItem): number | null;
function getAvailableQuantity(item: WishlistItem): number;
```

### useDibActions Hook Interface

```typescript
interface UseDibActionsOptions {
  onSuccess?: () => void;  // Called after successful dib/undib
  groupId?: string;
  groupMemberCount?: number;
}

interface UseDibActionsReturn {
  // Mutations
  callDibs: (itemId: string, quantity?: number) => Promise<void>;
  undoDibs: (itemId: string) => Promise<void>;

  // Group dib dialog state
  selectedGroupDibItem: WishlistItem | null;
  showStartGroupDibDialog: boolean;
  showJoinGroupDibDialog: boolean;
  showLeaveGroupDibDialog: boolean;
  showGroupDibSettingsDialog: boolean;

  // Group dib handlers
  openStartGroupDib: (item: WishlistItem) => void;
  openJoinGroupDib: (item: WishlistItem) => void;
  openLeaveGroupDib: (item: WishlistItem) => void;
  openGroupDibSettings: (item: WishlistItem) => void;
  closeGroupDibDialogs: () => void;
  handleGroupDibSuccess: () => void;

  // Quantity selector (for multi-quantity items)
  showQuantitySelector: boolean;
  quantitySelectorItem: WishlistItem | null;
  selectedQuantity: number;
  setSelectedQuantity: (qty: number) => void;
  openQuantitySelector: (item: WishlistItem) => void;
  closeQuantitySelector: () => void;

  // Undo confirmation
  showUndoConfirm: boolean;
  pendingUndoItem: WishlistItem | null;
  openUndoConfirm: (item: WishlistItem) => void;
  confirmUndoDibs: () => Promise<void>;
  cancelUndoDibs: () => void;

  // Confetti
  showConfetti: boolean;
  confettiKey: number;
  confettiButtonRect: DOMRect | undefined;
  triggerConfetti: (buttonRect?: DOMRect) => void;

  // Loading states
  isDibbing: boolean;
  isUndoing: boolean;

  // Helper functions (re-exported for convenience)
  helpers: {
    isItemDibbed: typeof isItemDibbed;
    isItemFullyClaimed: typeof isItemFullyClaimed;
    // ... etc
  };
}
```

---

## 4. Item Management

### useItemManagement Hook Interface

```typescript
interface UseItemManagementOptions {
  wishlistId: string;
  onItemsChanged?: () => void;
}

interface ItemFormData {
  name: string;
  notes: string;
  url: string;
  price: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  quantity: string;
  thumbnailUrl: string;
  size: string;
  color: string;
  colorHex: string;
  shipDirectlyToOwner: boolean;
}

interface UseItemManagementReturn {
  // Add item
  showAddDialog: boolean;
  openAddDialog: () => void;
  closeAddDialog: () => void;
  newItemData: ItemFormData;
  setNewItemData: (data: Partial<ItemFormData>) => void;
  resetNewItemData: () => void;
  handleAddItem: () => Promise<void>;

  // Edit item
  showEditDialog: boolean;
  editingItem: WishlistItem | null;
  editItemData: ItemFormData;
  openEditDialog: (item: WishlistItem) => void;
  closeEditDialog: () => void;
  setEditItemData: (data: Partial<ItemFormData>) => void;
  handleEditItem: () => Promise<void>;

  // Delete item
  showDeleteDialog: boolean;
  itemToDelete: WishlistItem | null;
  openDeleteDialog: (item: WishlistItem) => void;
  closeDeleteDialog: () => void;
  handleDeleteItem: () => Promise<void>;

  // Dib acknowledgment (for editing/deleting items with active dibs)
  dibAcknowledged: boolean;
  setDibAcknowledged: (ack: boolean) => void;
  deleteAcknowledged: boolean;
  setDeleteAcknowledged: (ack: boolean) => void;
  hasSensitiveChanges: boolean;  // Computed from editItemData vs editingItem
  itemToDeleteHasPurchasedDib: boolean;

  // Reveal dibbers
  showRevealConfirm: boolean;
  revealedDibbers: RevealedDibber[];
  dibbersRevealed: boolean;
  handleRevealDibbers: () => Promise<void>;

  // Metadata fetching
  isFetchingMetadata: boolean;
  fetchMetadataForNewItem: () => Promise<void>;
  fetchMetadataForEditItem: () => Promise<void>;

  // Image upload
  isDraggingNewItem: boolean;
  isDraggingEditItem: boolean;
  setIsDraggingNewItem: (dragging: boolean) => void;
  setIsDraggingEditItem: (dragging: boolean) => void;
  uploadImageForNewItem: (file: File) => Promise<void>;
  uploadImageForEditItem: (file: File) => Promise<void>;

  // Loading states
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
}
```

---

## 5. Key Patterns

### Handling List Type Variations

```typescript
interface ListContext {
  listType: 'wishlist' | 'shared-event-list';
  wishlistId: string;
  groupId: string | undefined;
  isOwnList: boolean;
  canManageItems: boolean;
  canDib: boolean;
}
```

### Comments Per Page Constant

```typescript
const COMMENTS_PER_PAGE = 3;
```

### Shake Animation Class

```css
/* Used for shakeCommentInput feedback */
.animate-shake {
  animation: shake 0.5s ease-in-out;
}
```

### CSS Group Hover Pattern (for reaction picker)

```tsx
<div className="group/react relative">
  {/* Always visible badges */}
  <div className="group-hover/react:opacity-0 group-hover/react:scale-0">
    {badges}
  </div>
  {/* Picker appears on hover */}
  <div className="opacity-0 group-hover/react:opacity-100 group-hover/react:scale-100">
    {picker}
  </div>
</div>
```

---

## 6. Import References

```typescript
// Icons used
import {
  ThumbsUp, Heart, PartyPopper, MessageCircleQuestion,
  MessageCircle, Smile, Reply, UserCheck, Check, X,
  Pencil, Trash2, Send, MoreVertical,
} from 'lucide-react';

// UI Components
import { Avatar, Badge, Button, Tooltip, Modal } from '@/shared/ui';

// Utils
import { handleCommentEnter } from '@/lib/utils/formKeyHandler';
import { formatRelativeTime } from '@/shared/lib/date-utils';
```
