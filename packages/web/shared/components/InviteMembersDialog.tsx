'use client';

import { useState } from 'react';
import { Modal, Stack, Text, Switch, Button, Input, Tabs } from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { RefreshCw, Loader2, Copy, Link, Mail, Send } from 'lucide-react';

interface InviteMembersDialogProps {
  opened: boolean;
  onClose: () => void;
  groupId: string;
  groupName: string;
}

type InviteTab = 'code' | 'link' | 'email';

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
  const sendEmailInvite = trpc.group.sendEmailInvite.useMutation();

  const [emailToInvite, setEmailToInvite] = useState('');
  const [suggestedDisplayName, setSuggestedDisplayName] = useState('');

  const codeInvite = invites?.find((inv) => inv.type === 'CODE');
  const linkInvite = invites?.find((inv) => inv.type === 'LINK');

  const handleGenerateCode = async () => {
    try {
      const result = await generateCode.mutateAsync({ groupId });
      notifications.success('Join code generated!');
      refetch();
      // Auto-copy the code
      await navigator.clipboard.writeText(result.code);
    } catch (error) {
      notifications.error('Failed to generate code', error);
    }
  };

  const handleRegenerateCode = async () => {
    try {
      const result = await regenerateCode.mutateAsync({ groupId });
      notifications.success('Code regenerated', 'Old code is now disabled');
      refetch();
      // Auto-copy the new code
      await navigator.clipboard.writeText(result.code);
    } catch (error) {
      notifications.error('Failed to regenerate code', error);
    }
  };

  const handleGenerateLink = async () => {
    try {
      const result = await generateLink.mutateAsync({ groupId });
      notifications.success('Invite link generated!');
      refetch();
      // Auto-copy the link
      await navigator.clipboard.writeText(result.url);
    } catch (error) {
      notifications.error('Failed to generate link', error);
    }
  };



  const handleDisableInvite = async (inviteId: string) => {
    try {
      await disableInvite.mutateAsync({ inviteId });
      notifications.success('Invite disabled');
      refetch();
    } catch (error) {
      notifications.error('Failed to disable invite', error);
    }
  };

  const handleSendEmailInvite = async () => {
    if (!emailToInvite.trim()) return;

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailToInvite)) {
      notifications.error('Invalid email', 'Please enter a valid email address');
      return;
    }

    try {
      await sendEmailInvite.mutateAsync({
        groupId,
        email: emailToInvite,
        suggestedDisplayName: suggestedDisplayName.trim(),
      });
      notifications.success('Invitation sent!', `An email has been sent to ${emailToInvite}`);
      setEmailToInvite('');
      setSuggestedDisplayName('');
      refetch();
    } catch (error) {
      notifications.error('Failed to send invite', error);
    }
  };

  const [activeTab, setActiveTab] = useState<InviteTab>('code');

  const handleTabChange = (next: string) => {
    setActiveTab((['code', 'link', 'email'].includes(next) ? (next as InviteTab) : 'code'));
  };

  return (
    <Modal opened={opened} onClose={onClose} title={`Invite Members to ${groupName}`} size="lg">
      <Stack gap="md">
        <Text size="sm" variant="muted">
          Share options in whichever format works best for your group
        </Text>

        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <Tabs.List className="tabs-boxed bg-base-200 p-1 text-sm">
            <Tabs.Tab value="code" className="flex-1">
              Join Code
            </Tabs.Tab>
            <Tabs.Tab value="link" className="flex-1">
              Invite Link
            </Tabs.Tab>
            <Tabs.Tab value="email" className="flex-1">
              Email Invite
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="code">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-lg font-semibold">Join Code</h3>
                <Switch
                  checked={!!codeInvite?.isActive}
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

              {codeInvite ? (
                <div className="space-y-4">
                  <div className="bg-base-200 relative flex items-center justify-center rounded-lg border-2 border-dashed p-8">
                    <div className="space-y-2 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <div
                          className="group relative cursor-pointer font-heading text-3xl font-bold tracking-widest transition-colors hover:text-primary"
                          onClick={async () => {
                            if (!codeInvite.code) return;
                            await navigator.clipboard.writeText(codeInvite.code);
                            notifications.success('Copied!', 'Join code copied to clipboard');
                          }}
                          title="Click to copy"
                        >
                          {codeInvite.code}
                          <Copy className="absolute -right-8 top-1/2 h-4 w-4 -translate-y-1/2 text-transparent group-hover:text-base-content/50 transition-colors" />
                        </div>
                      </div>
                      <p className="text-base-content/60 text-xs">
                        Used {codeInvite.usedCount} times • Expires{' '}
                        {new Date(codeInvite.expiresAt).toLocaleDateString()}
                      </p>
                    </div>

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

                  <p className="text-base-content/60 text-sm">
                    Share this 8-character code with people to invite. They&apos;ll enter it manually
                    on the Groups page to join.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-base-content/60">
                  Toggle the switch above to generate a join code for quick sharing.
                </p>
              )}
            </div>
          </Tabs.Panel>

          <Tabs.Panel value="link">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-lg font-semibold">Invite Link</h3>
                <Switch
                  checked={!!linkInvite?.isActive}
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

              {linkInvite && linkInvite.url ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <Input
                        value={linkInvite.url}
                        readOnly
                        onClick={(e) => e.currentTarget.select()}
                        leftIcon={<Link className="h-4 w-4" />}
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="shrink-0"
                      onClick={async () => {
                        await navigator.clipboard.writeText(linkInvite.url!);
                        notifications.success('Copied!', 'Invite link copied to clipboard');
                      }}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>

                  <p className="text-base-content/60 text-xs">
                    Used {linkInvite.usedCount} times • Expires{' '}
                    {new Date(linkInvite.expiresAt).toLocaleDateString()}
                  </p>

                  <p className="text-base-content/60 text-sm">
                    Share this link to invite people. They&apos;ll automatically join when they click
                    it—no code needed.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-base-content/60">
                  Toggle the switch above to generate a personalized invite link.
                </p>
              )}
            </div>
          </Tabs.Panel>

          <Tabs.Panel value="email">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-primary" />
                <h3 className="font-heading text-lg font-semibold">Invite by Email</h3>
              </div>

              <div className="space-y-4">
                <div className="space-y-3">
                  <Input
                    type="email"
                    value={emailToInvite}
                    onChange={(e) => setEmailToInvite(e.target.value)}
                    placeholder="Enter email address"
                    leftIcon={<Mail className="h-4 w-4" />}
                    onEnterSubmit={handleSendEmailInvite}
                  />

                  <Input
                    type="text"
                    value={suggestedDisplayName}
                    onChange={(e) => setSuggestedDisplayName(e.target.value)}
                    placeholder="Display name for invitee"
                    maxLength={50}
                    required
                  />
                  <Text size="xs" variant="muted" className="mt-1">
                    If they don&apos;t have an account, this name will be pre-filled (they can change it).
                  </Text>

                  <Button
                    onClick={handleSendEmailInvite}
                    disabled={sendEmailInvite.isPending || !emailToInvite.trim() || !suggestedDisplayName.trim()}
                    className="w-full"
                  >
                    {sendEmailInvite.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Send className="mr-2 h-4 w-4" />
                        Send Invitation
                      </>
                    )}
                  </Button>
                </div>

                <p className="text-base-content/60 text-sm">
                  Send a direct invitation to someone&apos;s email. They&apos;ll receive a link to join the
                  group, even if they don&apos;t have an account yet.
                </p>
              </div>
            </div>
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </Modal>
  );
}
