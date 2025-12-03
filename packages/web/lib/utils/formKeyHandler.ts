import { KeyboardEvent } from 'react';

type FormKeyHandlerOptions = {
  /**
   * Called when Enter is pressed (for single-line inputs) or when Enter is pressed in a comment textarea
   */
  onSubmit?: () => void;
  /**
   * Called when Escape is pressed
   */
  onCancel?: () => void;
  /**
   * If true, this is a multi-line field where Enter should insert a newline by default.
   * Set to false for single-line inputs where Enter should submit.
   * @default false
   */
  multiLine?: boolean;
  /**
   * For multi-line textareas that should submit on plain Enter (like comments).
   * When true, Enter will submit and Shift+Enter will insert a newline.
   * @default false
   */
  submitOnEnter?: boolean;
  /**
   * Whether to prevent default on Enter when submitting
   * @default true
   */
  preventDefault?: boolean;
};

/**
 * Creates an onKeyDown handler for form inputs and textareas.
 *
 * Behavior:
 * - Single-line inputs (multiLine=false): Enter submits
 * - Multi-line textareas (multiLine=true): Enter inserts newline, no submit shortcut unless submitOnEnter=true
 * - Comment textareas (multiLine=true, submitOnEnter=true): Enter submits, Shift+Enter inserts newline
 * - Escape always cancels if onCancel is provided
 */
export function createFormKeyHandler<T extends HTMLInputElement | HTMLTextAreaElement>(
  options: FormKeyHandlerOptions
) {
  const { onSubmit, onCancel, multiLine = false, submitOnEnter = false, preventDefault = true } = options;

  return (e: KeyboardEvent<T>) => {
    if (e.key === 'Enter') {
      // For multi-line fields without submitOnEnter, let Enter insert newline
      if (multiLine && !submitOnEnter) {
        return;
      }

      // For multi-line fields with submitOnEnter, Shift+Enter inserts newline
      if (multiLine && submitOnEnter && e.shiftKey) {
        return;
      }

      // Don't submit if using Cmd/Ctrl+Enter for multi-line (that's old behavior we're replacing)
      // For single-line inputs, submit on plain Enter
      // For multi-line with submitOnEnter, submit on plain Enter
      if (onSubmit) {
        if (preventDefault) {
          e.preventDefault();
        }
        onSubmit();
      }
    } else if (e.key === 'Escape' && onCancel) {
      e.preventDefault();
      onCancel();
    }
  };
}

/**
 * Shorthand for single-line input Enter handler
 */
export function handleInputEnter(onSubmit: () => void, onCancel?: () => void) {
  return createFormKeyHandler({ onSubmit, onCancel, multiLine: false });
}

/**
 * Shorthand for comment textarea Enter handler (Enter submits, Shift+Enter for newline)
 */
export function handleCommentEnter(onSubmit: () => void, onCancel?: () => void) {
  return createFormKeyHandler({ onSubmit, onCancel, multiLine: true, submitOnEnter: true });
}
