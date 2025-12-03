'use client';

import { useEffect } from 'react';
import { Avatar } from '@/shared/ui';
import { handleCommentEnter } from '@/lib/utils/formKeyHandler';
import { formatRelativeTime } from '@/shared/lib/date-utils';
import { cn } from '@/lib/utils';
import { UserCheck, Reply, EyeOff, Eye, Send, MessageCircle } from 'lucide-react';
import type { ReplyTarget } from '@/shared/hooks/useItemComments';

export interface InlineCommentsSectionProps {
  itemId: string;
  isExpanded: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  comments: any[];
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
  onClose?: () => void;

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
  isUpdating: boolean;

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

  // Highlight (for notification navigation)
  highlightedCommentId?: string | null;
  onClearHighlight?: () => void;
}

export function InlineCommentsSection({
  itemId,
  isExpanded,
  comments,
  displayLimit,
  totalCount,
  inputText,
  onInputChange,
  shareWithOwner,
  onShareWithOwnerChange,
  onSubmit,
  isSubmitting,
  shakeInput,
  onClose,
  replyTarget,
  onStartReply,
  onCancelReply,
  editingCommentId,
  editCommentText,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onEditTextChange,
  isUpdating,
  onDeleteComment,
  onLoadMore,
  currentUserName,
  currentUserAvatar,
  isWishlistOwner,
  showShareWithOwnerToggle,
  highlightedCommentId,
  onClearHighlight,
}: InlineCommentsSectionProps) {
  // Handle auto-scroll and highlight clearing for highlighted comments
  useEffect(() => {
    if (!isExpanded || !highlightedCommentId) return;

    // Small delay to ensure DOM is ready
    const scrollTimer = setTimeout(() => {
      const commentElement = document.getElementById(`comment-${highlightedCommentId}`);
      if (commentElement) {
        commentElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 300);

    // Clear highlight after animation
    const clearTimer = setTimeout(() => {
      onClearHighlight?.();
    }, 3000);

    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [isExpanded, highlightedCommentId, onClearHighlight]);

  if (!isExpanded) return null;

  const visibleComments = comments.slice(0, displayLimit);
  const remainingCount = comments.length - displayLimit;

  const getRelativeTime = (date: Date | string): string => {
    return formatRelativeTime(new Date(date));
  };

  return (
    <div className="inline-comments-section mt-3 rounded-lg bg-base-100 p-4 border border-base-300">
      {/* Comments list */}
      <div className="space-y-3 mb-3">
        {visibleComments.length > 0 ? (
          <>
            {visibleComments.map((comment) => {
              const isHighlighted = highlightedCommentId === comment.id;
              return (
              <div
                key={comment.id}
                id={`comment-${comment.id}`}
                className={cn(
                  'flex gap-2.5 group/comment rounded-lg transition-all duration-500',
                  isHighlighted && 'bg-primary/10 ring-2 ring-primary ring-offset-1 ring-offset-base-100 p-2 -m-2'
                )}
              >
                <Avatar
                  src={comment.userEffectiveAvatarUrl}
                  alt={comment.userEffectiveDisplayName}
                  fallback={comment.userEffectiveDisplayName?.charAt(0).toUpperCase() || '?'}
                  size="sm"
                  className="shrink-0 w-7! h-7!"
                />
                <div className="flex-1 min-w-0">
                  {editingCommentId === comment.id ? (
                    /* Edit mode */
                    <div className="flex flex-col gap-1.5">
                      <textarea
                        value={editCommentText}
                        onChange={(e) => {
                          onEditTextChange(e.target.value);
                          e.target.style.height = 'auto';
                          e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                        }}
                        onKeyDown={handleCommentEnter(onSaveEdit, onCancelEdit)}
                        className="w-full resize-none rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        rows={1}
                        style={{ minHeight: '36px' }}
                        autoFocus
                      />
                      <div className="flex gap-2 justify-end">
                        <button onClick={onCancelEdit} className="btn btn-ghost btn-sm">
                          Cancel
                        </button>
                        <button
                          onClick={onSaveEdit}
                          disabled={!editCommentText.trim() || isUpdating}
                          className="btn btn-primary btn-sm"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* View mode */
                    <>
                      <p className="text-sm">
                        <span className="font-semibold">{comment.userEffectiveDisplayName}</span>
                        {comment.visibleToOwner && !comment.isFromOwner && (
                          <span title="Visible to list owner">
                            <UserCheck className="inline h-3.5 w-3.5 ml-1 text-success" />
                          </span>
                        )}
                        <span className="text-base-content/80 ml-1.5">{comment.content}</span>
                      </p>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm text-base-content/50">
                          {getRelativeTime(comment.createdAt)}
                        </span>
                        {comment.isEdited && (
                          <span className="text-sm text-base-content/40">· edited</span>
                        )}
                        {/* Reply/Edit/Delete actions - always visible on mobile, hover on desktop */}
                        <div className="md:opacity-0 md:group-hover/comment:opacity-100 transition-opacity flex gap-1.5">
                          {/* Reply button - not shown to owner viewing their own wishlist */}
                          {!isWishlistOwner && (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const isVisibleComment = comment.visibleToOwner || comment.isFromOwner;
                                  onStartReply(comment.id, comment.userEffectiveDisplayName, isVisibleComment);
                                }}
                                className="text-sm text-primary hover:underline"
                              >
                                Reply
                              </button>
                              {comment.isOwnComment && <span className="text-base-content/30">·</span>}
                            </>
                          )}
                          {/* Edit/Delete actions - only for own comments */}
                          {comment.isOwnComment && (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onStartEdit(comment.id, comment.content);
                                }}
                                className="text-sm text-primary hover:underline"
                              >
                                Edit
                              </button>
                              <span className="text-base-content/30">·</span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm('Delete this comment?')) {
                                    onDeleteComment(comment.id);
                                  }
                                }}
                                className="text-sm text-error hover:underline"
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Nested replies */}
                      {comment.replies && comment.replies.length > 0 && (
                        <div className="mt-2.5 ml-4 pl-2.5 border-l-2 border-base-300 space-y-2.5">
                          {comment.replies.map((reply: typeof comment & { replyToDisplayName?: string | null }) => {
                            const isReplyHighlighted = highlightedCommentId === reply.id;
                            return (
                            <div
                              key={reply.id}
                              id={`comment-${reply.id}`}
                              className={cn(
                                'flex gap-2 group/reply rounded-lg transition-all duration-500',
                                isReplyHighlighted && 'bg-primary/10 ring-2 ring-primary ring-offset-1 ring-offset-base-100 p-2 -m-2'
                              )}
                            >
                              <Avatar
                                src={reply.userEffectiveAvatarUrl}
                                alt={reply.userEffectiveDisplayName}
                                fallback={reply.userEffectiveDisplayName?.charAt(0).toUpperCase() || '?'}
                                size="sm"
                                className="shrink-0 w-6! h-6!"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm">
                                  <span className="font-semibold">{reply.userEffectiveDisplayName}</span>
                                  {reply.visibleToOwner && (
                                    <span title="Visible to list owner">
                                      <UserCheck className="inline h-3 w-3 ml-0.5 text-success" />
                                    </span>
                                  )}
                                  {reply.replyToDisplayName && (
                                    <span className="text-primary/70 ml-1">@{reply.replyToDisplayName}</span>
                                  )}
                                  <span className="text-base-content/80 ml-1">{reply.content}</span>
                                </p>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-sm text-base-content/50">
                                    {getRelativeTime(reply.createdAt)}
                                  </span>
                                  {reply.isEdited && (
                                    <span className="text-sm text-base-content/40">· edited</span>
                                  )}
                                  {/* Reply/Edit/Delete actions for replies - always visible on mobile, hover on desktop */}
                                  <div className="md:opacity-0 md:group-hover/reply:opacity-100 transition-opacity flex gap-1.5">
                                    {!isWishlistOwner && (
                                      <>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const isVisibleComment = reply.visibleToOwner;
                                            onStartReply(reply.id, reply.userEffectiveDisplayName, isVisibleComment);
                                          }}
                                          className="text-sm text-primary hover:underline"
                                        >
                                          Reply
                                        </button>
                                        {reply.isOwnComment && <span className="text-base-content/30">·</span>}
                                      </>
                                    )}
                                    {reply.isOwnComment && (
                                      <>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            onStartEdit(reply.id, reply.content);
                                          }}
                                          className="text-sm text-primary hover:underline"
                                        >
                                          Edit
                                        </button>
                                        <span className="text-base-content/30">·</span>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (confirm('Delete this reply?')) {
                                              onDeleteComment(reply.id);
                                            }
                                          }}
                                          className="text-sm text-error hover:underline"
                                        >
                                          Delete
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                          })}
                        </div>
                      )}

                      {/* Inline reply input - shows under the comment being replied to */}
                      {replyTarget?.commentId === comment.id && replyTarget && (
                        <ReplyInputSection
                          replyTarget={replyTarget}
                          inputText={inputText}
                          onInputChange={onInputChange}
                          onSubmit={onSubmit}
                          onCancelReply={onCancelReply}
                          shareWithOwner={shareWithOwner}
                          onShareWithOwnerChange={onShareWithOwnerChange}
                          isSubmitting={isSubmitting}
                          currentUserName={currentUserName}
                          currentUserAvatar={currentUserAvatar}
                          showShareWithOwnerToggle={showShareWithOwnerToggle && !replyTarget.isVisible}
                        />
                      )}
                    </>
                  )}
                </div>
              </div>
            );
            })}

            {/* Load more button */}
            {remainingCount > 0 && (
              <button
                onClick={onLoadMore}
                className="text-sm text-primary hover:underline flex items-center gap-1.5"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Show {Math.min(remainingCount, 3)} more {remainingCount === 1 ? 'comment' : 'comments'}
                {remainingCount > 3 && ` (${remainingCount} total)`}
              </button>
            )}
          </>
        ) : (
          <p className="text-sm text-base-content/50 text-center py-2">No comments yet. Be the first!</p>
        )}
      </div>

      {/* Main comment input - only show when not replying */}
      {!replyTarget && (
        <MainCommentInput
          inputText={inputText}
          onInputChange={onInputChange}
          onSubmit={onSubmit}
          onClose={onClose}
          shareWithOwner={shareWithOwner}
          onShareWithOwnerChange={onShareWithOwnerChange}
          isSubmitting={isSubmitting}
          shakeInput={shakeInput}
          currentUserName={currentUserName}
          currentUserAvatar={currentUserAvatar}
          showShareWithOwnerToggle={showShareWithOwnerToggle}
        />
      )}
    </div>
  );
}

// Sub-component for the main comment input
interface MainCommentInputProps {
  inputText: string;
  onInputChange: (text: string) => void;
  onSubmit: () => void;
  onClose?: () => void;
  shareWithOwner: boolean;
  onShareWithOwnerChange: (share: boolean) => void;
  isSubmitting: boolean;
  shakeInput: boolean;
  currentUserName: string;
  currentUserAvatar: string | null;
  showShareWithOwnerToggle: boolean;
}

function MainCommentInput({
  inputText,
  onInputChange,
  onSubmit,
  onClose,
  shareWithOwner,
  onShareWithOwnerChange,
  isSubmitting,
  shakeInput,
  currentUserName,
  currentUserAvatar,
  showShareWithOwnerToggle,
}: MainCommentInputProps) {
  return (
    <div
      className={`flex gap-2.5 items-start ${shakeInput ? 'animate-shake' : ''}`}
    >
      <Avatar
        src={currentUserAvatar}
        alt={currentUserName}
        fallback={currentUserName?.charAt(0).toUpperCase() || 'Y'}
        size="sm"
        className="shrink-0 w-7! h-7! mt-1"
      />
      <div className="flex-1">
        <textarea
          value={inputText}
          onChange={(e) => {
            onInputChange(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
          }}
          onKeyDown={handleCommentEnter(onSubmit, onClose)}
          placeholder="Add a comment..."
          className="w-full resize-none rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          rows={1}
          style={{ minHeight: '36px' }}
        />
        <div className="mt-1.5 flex items-center justify-end gap-2">
          {/* Secret/Public toggle */}
          {showShareWithOwnerToggle && (
            <SecretPublicToggle
              shareWithOwner={shareWithOwner}
              onShareWithOwnerChange={onShareWithOwnerChange}
            />
          )}
          <button
            onClick={onSubmit}
            disabled={!inputText.trim() || isSubmitting}
            className="btn btn-primary btn-sm gap-1"
          >
            <Send className="h-3.5 w-3.5" />
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

// Sub-component for the reply input
interface ReplyInputSectionProps {
  replyTarget: ReplyTarget;
  inputText: string;
  onInputChange: (text: string) => void;
  onSubmit: () => void;
  onCancelReply: () => void;
  shareWithOwner: boolean;
  onShareWithOwnerChange: (share: boolean) => void;
  isSubmitting: boolean;
  currentUserName: string;
  currentUserAvatar: string | null;
  showShareWithOwnerToggle: boolean;
}

function ReplyInputSection({
  replyTarget,
  inputText,
  onInputChange,
  onSubmit,
  onCancelReply,
  shareWithOwner,
  onShareWithOwnerChange,
  isSubmitting,
  currentUserName,
  currentUserAvatar,
  showShareWithOwnerToggle,
}: ReplyInputSectionProps) {
  return (
    <div className="mt-2.5 ml-4 pl-2.5 border-l-2 border-primary/50">
      <div className="flex items-center gap-1.5 text-sm text-base-content/60 mb-1.5">
        <Reply className="h-3 w-3" />
        <span>
          Replying to <strong>{replyTarget.userName}</strong>
        </span>
        {replyTarget.isVisible && <span className="text-success">(public)</span>}
        <button
          onClick={onCancelReply}
          className="ml-auto text-base-content/50 hover:text-error text-sm"
        >
          ✕
        </button>
      </div>
      <div className="flex gap-2 items-start">
        <Avatar
          src={currentUserAvatar}
          alt={currentUserName}
          fallback={currentUserName?.charAt(0).toUpperCase() || 'Y'}
          size="sm"
          className="shrink-0 w-6! h-6! mt-1"
        />
        <div className="flex-1">
          <textarea
            value={inputText}
            onChange={(e) => {
              onInputChange(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
            }}
            onKeyDown={handleCommentEnter(onSubmit, onCancelReply)}
            placeholder={`Reply to ${replyTarget.userName}...`}
            className="w-full resize-none rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            rows={1}
            style={{ minHeight: '36px' }}
            autoFocus
          />
          <div className="mt-1.5 flex items-center justify-end gap-2">
            {showShareWithOwnerToggle && (
              <SecretPublicToggle
                shareWithOwner={shareWithOwner}
                onShareWithOwnerChange={onShareWithOwnerChange}
              />
            )}
            <button
              onClick={onSubmit}
              disabled={!inputText.trim() || isSubmitting}
              className="btn btn-primary btn-sm gap-1"
            >
              <Send className="h-3.5 w-3.5" />
              Reply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Sub-component for the Secret/Public toggle
interface SecretPublicToggleProps {
  shareWithOwner: boolean;
  onShareWithOwnerChange: (share: boolean) => void;
}

function SecretPublicToggle({ shareWithOwner, onShareWithOwnerChange }: SecretPublicToggleProps) {
  return (
    <div className="flex items-center gap-0.5 rounded-lg bg-base-200 p-0.5 h-7">
      <button
        type="button"
        onClick={() => onShareWithOwnerChange(false)}
        className={`flex items-center gap-1 rounded-md px-2.5 h-6 text-sm font-medium transition-all ${
          !shareWithOwner
            ? 'bg-base-100 text-base-content shadow-sm'
            : 'text-base-content/50 hover:text-base-content/70'
        }`}
      >
        <EyeOff className="h-3.5 w-3.5" />
        <span>Secret</span>
      </button>
      <button
        type="button"
        onClick={() => onShareWithOwnerChange(true)}
        className={`flex items-center gap-1 rounded-md px-2.5 h-6 text-sm font-medium transition-all ${
          shareWithOwner
            ? 'bg-success/20 text-success shadow-sm'
            : 'text-base-content/50 hover:text-base-content/70'
        }`}
      >
        <Eye className="h-3.5 w-3.5" />
        <span>Public</span>
      </button>
    </div>
  );
}
