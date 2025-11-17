'use client';

import { Modal, Stack, Text, Divider, Switch } from '@mantine/core';
import { Button, Label, Badge, Input } from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@mantine/notifications';
import { RefreshCw, Loader2, Copy, Link } from 'lucide-react';

interface InviteMembersDialogProps {
  opened: boolean;
  onClose: () => void;
  groupId: string;
  groupName: string;
}

export function InviteMembersDialog({
  opened,
  onClose,
  groupId,
  groupName,
}: InviteMembersDialogProps) {
  const { data: invites, refetch } = trpc.group.listActiveInvites.useQuery(
    { groupId },
    { enabled: opened }
  );

  const generateCode = trpc.group.generateJoinCode.useMutation();
  const generateLink = trpc.group.generateInviteLink.useMutation();
  const regenerateCode = trpc.group.regenerateJoinCode.useMutation();
  const disableInvite = trpc.group.disableInvite.useMutation();

  const codeInvite = invites?.find((inv) => inv.type === 'CODE');
  const linkInvite = invites?.find((inv) => inv.type === 'LINK');

  const handleGenerateCode = async () => {
    try {
      const result = await generateCode.mutateAsync({ groupId });
      notifications.show({ title: 'Success', message: 'Join code generated!', color: 'green' });
      refetch();
      // Auto-copy the code
      await navigator.clipboard.writeText(result.code);
    } catch (error) {
      notifications.show({
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to generate code',
        color: 'red',
      });
    }
  };

  const handleRegenerateCode = async () => {
    try {
      const result = await regenerateCode.mutateAsync({ groupId });
      notifications.show({
        title: 'Success',
        message: 'New join code generated! Old code is now disabled.',
        color: 'green',
      });
      refetch();
      // Auto-copy the new code
      await navigator.clipboard.writeText(result.code);
    } catch (error) {
      notifications.show({
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to regenerate code',
        color: 'red',
      });
    }
  };

  const handleGenerateLink = async () => {
    try {
      const result = await generateLink.mutateAsync({ groupId });
      notifications.show({ title: 'Success', message: 'Invite link generated!', color: 'green' });
      refetch();
      // Auto-copy the link
      await navigator.clipboard.writeText(result.url);
    } catch (error) {
      notifications.show({
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to generate link',
        color: 'red',
      });
    }
  };



  const handleDisableInvite = async (inviteId: string) => {
    try {
      await disableInvite.mutateAsync({ inviteId });
      notifications.show({ title: 'Success', message: 'Invite disabled', color: 'green' });
      refetch();
    } catch (error) {
      notifications.show({
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to disable invite',
        color: 'red',
      });
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`Invite Members to ${groupName}`}
      size="lg"
      styles={{ body: { maxHeight: '80vh', overflowY: 'auto' } }}
    >
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          Share a join code or invite link to add new members
        </Text>
        {/* Join Code Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Join Code</h3>
            <Switch
              checked={!!(codeInvite?.isActive)}
              onChange={async (event) => {
                if (event.currentTarget.checked) {
                  await handleGenerateCode();
                } else if (codeInvite) {
                  await handleDisableInvite(codeInvite.id);
                }
              }}
              disabled={generateCode.isPending || disableInvite.isPending}
            />
          </div>

          {codeInvite && (
            <div className="space-y-4">
              <div className="bg-muted relative flex items-center justify-center rounded-lg border-2 border-dashed p-8">
                <div className="space-y-2 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <div
                      className="group relative cursor-pointer font-mono text-3xl font-bold tracking-widest transition-colors hover:text-primary"
                      onClick={async () => {
                        if (!codeInvite.code) return;
                        await navigator.clipboard.writeText(codeInvite.code);
                        notifications.show({
                          title: 'Copied!',
                          message: 'Join code copied to clipboard',
                          color: 'green',
                        });
                      }}
                      title="Click to copy"
                    >
                      {codeInvite.code}
                      <Copy className="absolute -right-8 top-1/2 h-4 w-4 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-50" />
                    </div>
                  </div>
                  <p className="text-muted-foreground text-xs">
                    Used {codeInvite.usedCount} times • Expires{' '}
                    {new Date(codeInvite.expiresAt).toLocaleDateString()}
                  </p>
                </div>

                {/* Regenerate button in corner */}
                <div className="absolute right-2 top-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleRegenerateCode}
                    disabled={regenerateCode.isPending}
                    title="Generate a new code (old code will be disabled)"
                  >
                    {regenerateCode.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <p className="text-muted-foreground text-sm">
                Share this 8-character code with people to invite. They&apos;ll enter it manually on
                the Groups page to join.
              </p>
            </div>
          )}
        </div>

        <Divider my="md" />

        {/* Invite Link Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Invite Link</h3>
            <Switch
              checked={!!(linkInvite?.isActive)}
              onChange={async (event) => {
                if (event.currentTarget.checked) {
                  await handleGenerateLink();
                } else if (linkInvite) {
                  await handleDisableInvite(linkInvite.id);
                }
              }}
              disabled={generateLink.isPending || disableInvite.isPending}
            />
          </div>

          {linkInvite && linkInvite.url && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <Input
                    value={linkInvite.url}
                    readOnly
                    onClick={(e) => e.currentTarget.select()}
                    leftSection={<Link className="h-4 w-4" />}
                  />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="shrink-0"
                  onClick={async () => {
                    await navigator.clipboard.writeText(linkInvite.url!);
                    notifications.show({
                      title: 'Copied!',
                      message: 'Invite link copied to clipboard',
                      color: 'green',
                    });
                  }}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex items-center justify-between">
                <p className="text-muted-foreground text-xs">
                  Used {linkInvite.usedCount} times • Expires{' '}
                  {new Date(linkInvite.expiresAt).toLocaleDateString()}
                </p>
              </div>

              <p className="text-muted-foreground text-sm">
                Share this link to invite people. They&apos;ll automatically join when they click
                it—no code needed.
              </p>
            </div>
          )}
        </div>
      </Stack>
    </Modal>
  );
}
