/**
 * useConfirmModal hook
 * Replacement for @mantine/modals openConfirmModal
 * Provides a programmatic confirmation dialog
 */

'use client';

import * as React from 'react';
import { ConfirmModal, type ConfirmModalProps } from '@/shared/ui/confirm-modal';

interface ConfirmModalOptions {
  title?: string;
  message?: React.ReactNode;
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: 'default' | 'destructive';
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

export function useConfirmModal() {
  const [modalState, setModalState] = React.useState<{
    opened: boolean;
    options: ConfirmModalOptions | null;
  }>({
    opened: false,
    options: null,
  });

  const openConfirmModal = React.useCallback((options: ConfirmModalOptions) => {
    setModalState({
      opened: true,
      options,
    });
  }, []);

  const closeConfirmModal = React.useCallback(() => {
    if (modalState.options?.onCancel) {
      modalState.options.onCancel();
    }
    setModalState({
      opened: false,
      options: null,
    });
  }, [modalState.options]);

  const handleConfirm = React.useCallback(async () => {
    if (modalState.options?.onConfirm) {
      await modalState.options.onConfirm();
    }
    setModalState({
      opened: false,
      options: null,
    });
  }, [modalState.options]);

  const ConfirmModalComponent = React.useMemo(() => {
    if (!modalState.options) return null;

    return (
      <ConfirmModal
        opened={modalState.opened}
        onClose={closeConfirmModal}
        onConfirm={handleConfirm}
        title={modalState.options.title}
        message={modalState.options.message}
        confirmLabel={modalState.options.confirmLabel}
        cancelLabel={modalState.options.cancelLabel}
        confirmVariant={modalState.options.confirmVariant}
      >
        {modalState.options.children}
      </ConfirmModal>
    );
  }, [modalState, closeConfirmModal, handleConfirm]);

  return {
    ConfirmModalComponent,
    openConfirmModal,
    closeConfirmModal,
  };
}
