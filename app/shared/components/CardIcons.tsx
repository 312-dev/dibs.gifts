'use client';

import { Gift, Users, User } from 'lucide-react';
import { ActionIcon } from '@/shared/ui';

export function WishlistIcon() {
  return (
    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-primary/20 to-primary/10">
      <Gift className="h-6 w-6 text-primary" strokeWidth={2.5} />
    </div>
  );
}

export function GroupIcon() {
  return (
    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-secondary/20 to-secondary/10">
      <Users className="h-6 w-6 text-secondary" strokeWidth={2.5} />
    </div>
  );
}

export function ProfileIcon() {
  return (
    <ActionIcon
      variant="subtle"
      radius="xl"
      size="lg"
      className="transition-colors text-muted-foreground hover:text-foreground"
    >
      <User className="h-5 w-5" />
    </ActionIcon>
  );
}
