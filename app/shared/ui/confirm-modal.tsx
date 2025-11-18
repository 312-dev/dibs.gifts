/**
 * ConfirmModal component
 * Reusable confirmation modal built with daisyUI
 */

'use client';

import * as React from 'react';
import { Modal } from './modal';
import { Button } from './button';
import { Stack } from './stack';
import { Group } from './group';

export interface ConfirmModalProps {
  opened: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  message?: React.ReactNode;
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: 'default' | 'destructive';
  loading?: boolean;
}

export function ConfirmModal({
  opened,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'default',
  loading = false,
}: ConfirmModalProps) {
  const [isLoading, setIsLoading] = React.useState(false);

  const handleConfirm = async () => {
    setIsLoading(true);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      console.error('Confirm action failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal opened={opened} onClose={onClose} title={title} size="sm">
      <Stack>
        {message && <div className="text-base">{message}</div>}
        {children}
        <Group justify="flex-end" gap="sm">
          <Button variant="outline" onClick={onClose} disabled={isLoading || loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={confirmVariant}
            onClick={handleConfirm}
            disabled={isLoading || loading}
            className={isLoading || loading ? 'loading' : ''}
          >
            {confirmLabel}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
