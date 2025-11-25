'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronDown, Zap } from 'lucide-react';
import { Card, CardTitle, CardDescription, CardContent } from '@/shared/ui';
import { WishlistIcon, GroupIcon, ProfileIcon } from '@/shared/components/CardIcons';
import { cn } from '@/lib/utils/cn';

const STORAGE_KEY = 'quickLinksExpanded';

export function QuickLinks() {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null) {
      setIsExpanded(stored === 'true');
    }
    setIsHydrated(true);
  }, []);

  const handleToggle = () => {
    const newValue = !isExpanded;
    setIsExpanded(newValue);
    localStorage.setItem(STORAGE_KEY, String(newValue));
  };

  const expanded = isHydrated ? isExpanded : true;

  return (
    <div>
      {/* Header */}
      <button
        onClick={handleToggle}
        className="flex items-center gap-2 mb-4 group cursor-pointer"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
          <Zap className="h-4 w-4 text-primary" />
        </div>
        <span className="text-base font-medium text-base-content">Quick Links</span>
        <ChevronDown
          className={cn(
            'h-4 w-4 text-base-content/40 transition-transform duration-200',
            expanded ? 'rotate-0' : '-rotate-90'
          )}
        />
      </button>

      {/* Content */}
      <div
        className={cn(
          'grid gap-4 grid-cols-1 md:grid-cols-3 overflow-hidden transition-all duration-300',
          expanded ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'
        )}
      >
        {/* My Wishlists */}
        <Link href="/wishlists" className="block">
          <Card className="h-full border-l-4 border-primary hover:shadow-lg transition-shadow duration-200 cursor-pointer">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-primary/10">
                  <WishlistIcon className="w-5 h-5 text-primary" />
                </div>
                <CardTitle className="text-lg font-semibold">My Wishlists</CardTitle>
              </div>
              <CardDescription className="text-sm text-base-content/60">
                Create and manage your wishlists
              </CardDescription>
            </CardContent>
          </Card>
        </Link>

        {/* My Groups */}
        <Link href="/groups" className="block">
          <Card className="h-full border-l-4 border-secondary hover:shadow-lg transition-shadow duration-200 cursor-pointer">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-secondary/10">
                  <GroupIcon className="w-5 h-5 text-secondary" />
                </div>
                <CardTitle className="text-lg font-semibold">My Groups</CardTitle>
              </div>
              <CardDescription className="text-sm text-base-content/60">
                Manage your family and friend groups
              </CardDescription>
            </CardContent>
          </Card>
        </Link>

        {/* Profile Settings */}
        <Link href="/account" className="block">
          <Card className="h-full border-l-4 border-accent hover:shadow-lg transition-shadow duration-200 cursor-pointer">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-accent/10">
                  <ProfileIcon className="w-5 h-5 text-accent" />
                </div>
                <CardTitle className="text-lg font-semibold">Your Profile</CardTitle>
              </div>
              <CardDescription className="text-sm text-base-content/60">
                Update your profile and preferences
              </CardDescription>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
