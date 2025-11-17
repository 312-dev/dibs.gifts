'use client';

import { useState } from 'react';
import { Modal, Group, Stack, Text } from '@mantine/core';
import { Input, Button, Label } from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@mantine/notifications';
import { Loader2 } from 'lucide-react';

interface JoinGroupDialogProps {
  opened: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function JoinGroupDialog({ opened, onClose, onSuccess }: JoinGroupDialogProps) {
  const [joinCode, setJoinCode] = useState('');
  const joinGroup = trpc.group.joinGroup.useMutation();

  const handleJoin = async () => {
    if (!joinCode.trim()) {
      notifications.show({ title: 'Error', message: 'Please enter a join code', color: 'red' });
      return;
    }

    try {
      const result = await joinGroup.mutateAsync({
        code: joinCode.toUpperCase().trim(),
      });

      notifications.show({
        title: 'Success',
        message: `Welcome to ${result.group.name}!`,
        color: 'green',
      });
      setJoinCode('');
      onClose();

      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      notifications.show({
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to join group',
        color: 'red',
      });
    }
  };

  const handleInputChange = (value: string) => {
    // Auto-uppercase and limit to 8 characters
    setJoinCode(value.toUpperCase().slice(0, 8));
  };

  return (
    <Modal opened={opened} onClose={onClose} title="Join a Group" size="md">
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          Enter the 8-character join code you received to join a group
        </Text>

        <Stack gap="xs">
          <Label htmlFor="joinCode">Join Code</Label>
          <Input
            id="joinCode"
            value={joinCode}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="ABC12XYZ"
            className="text-center font-mono text-2xl tracking-widest uppercase"
            maxLength={8}
            autoFocus
          />
          <Text size="xs" c="dimmed">
            Join codes are 8 characters (letters and numbers)
          </Text>
        </Stack>

        <Group justify="flex-end" mt="md">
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
