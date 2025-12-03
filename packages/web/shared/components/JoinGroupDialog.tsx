'use client';

import { useState } from 'react';
import { Modal, Group, Stack, Text, Input, Button, Label } from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { Loader2 } from 'lucide-react';

interface JoinGroupDialogProps {
  opened: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function JoinGroupDialog({ opened, onClose, onSuccess }: JoinGroupDialogProps) {
  const [joinCode, setJoinCode] = useState('');
  const utils = trpc.useUtils();
  const joinGroup = trpc.group.joinGroup.useMutation();

  const handleJoin = async () => {
    if (!joinCode.trim()) {
      notifications.error('Please enter a join code');
      return;
    }

    try {
      const result = await joinGroup.mutateAsync({
        code: joinCode.toUpperCase().trim(),
      });

      // Invalidate pending invites immediately so any outstanding invite for this group disappears
      utils.group.listPendingInvitesForUser.invalidate();
      utils.notification.getUnreadCount.invalidate();

      notifications.success('Welcome!', `You've joined ${result.group.name}`);
      setJoinCode('');
      onClose();

      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      notifications.error('Failed to join group', error);
    }
  };

  const handleInputChange = (value: string) => {
    // Auto-uppercase and limit to 8 characters
    setJoinCode(value.toUpperCase().slice(0, 8));
  };

  return (
    <Modal opened={opened} onClose={onClose} title="Join a Group" size="md">
      <Stack gap="md">
        <Text size="sm" variant="muted">
          Enter the 8-character join code you received to join a group
        </Text>

        <Stack gap="xs">
          <Label htmlFor="joinCode">Join Code</Label>
          <Input
            id="joinCode"
            value={joinCode}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="ABC12XYZ"
            className="text-center font-heading text-2xl tracking-widest uppercase"
            maxLength={8}
            autoFocus
            onEnterSubmit={() => {
              if (joinCode.length === 8 && !joinGroup.isPending) {
                handleJoin();
              }
            }}
          />
          <Text size="xs" variant="muted">
            Join codes are 8 characters (letters and numbers)
          </Text>
        </Stack>

        <Group justify="end" className="mt-4">
          <Button
            variant="outline"
            onClick={() => {
              setJoinCode('');
              onClose();
            }}
            disabled={joinGroup.isPending}
          >
            Cancel
          </Button>
          <Button onClick={handleJoin} disabled={joinGroup.isPending || joinCode.length !== 8}>
            {joinGroup.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Join Group
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
