'use client';

import { useState, useEffect } from 'react';
import { Users, DollarSign, Mail } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Input,
  Button,
  Label,
} from '@/shared/ui';
import { notifications } from '@/shared/lib/toast';

export function GroupDibsSettings() {
  const utils = trpc.useUtils();
  const { data: preferences, isLoading } = trpc.user.getGroupDibPreferences.useQuery();
  const updatePreferences = trpc.user.updateGroupDibPreferences.useMutation({
    onSuccess: () => {
      notifications.success('Group dib settings saved');
      utils.user.getGroupDibPreferences.invalidate();
    },
    onError: (error) => {
      notifications.error('Failed to save settings', error.message);
    },
  });

  // Payment methods state
  const [venmo, setVenmo] = useState('');
  const [paypal, setPaypal] = useState('');
  const [zelle, setZelle] = useState('');
  const [cashapp, setCashapp] = useState('');

  // Email preferences state
  const [emailGroupDibJoined, setEmailGroupDibJoined] = useState(true);
  const [emailGroupDibLeft, setEmailGroupDibLeft] = useState(true);
  const [emailGroupDibPurchased, setEmailGroupDibPurchased] = useState(true);
  const [emailGroupDibDeadline, setEmailGroupDibDeadline] = useState(true);
  const [emailContributionChanged, setEmailContributionChanged] = useState(true);
  const [emailPriceChanged, setEmailPriceChanged] = useState(true);

  // Track if there are unsaved changes
  const [hasChanges, setHasChanges] = useState(false);

  // Load preferences
  useEffect(() => {
    if (preferences) {
      setVenmo(preferences.paymentMethods?.venmo || '');
      setPaypal(preferences.paymentMethods?.paypal || '');
      setZelle(preferences.paymentMethods?.zelle || '');
      setCashapp(preferences.paymentMethods?.cashapp || '');
      setEmailGroupDibJoined(preferences.emailPreferences?.groupDibJoined ?? true);
      setEmailGroupDibLeft(preferences.emailPreferences?.groupDibLeft ?? true);
      setEmailGroupDibPurchased(preferences.emailPreferences?.groupDibPurchased ?? true);
      setEmailGroupDibDeadline(preferences.emailPreferences?.groupDibDeadline ?? true);
      setEmailContributionChanged(preferences.emailPreferences?.contributionChanged ?? true);
      setEmailPriceChanged(preferences.emailPreferences?.priceChanged ?? true);
    }
  }, [preferences]);

  // Track changes
  useEffect(() => {
    if (!preferences) return;
    const paymentChanged =
      venmo !== (preferences.paymentMethods?.venmo || '') ||
      paypal !== (preferences.paymentMethods?.paypal || '') ||
      zelle !== (preferences.paymentMethods?.zelle || '') ||
      cashapp !== (preferences.paymentMethods?.cashapp || '');
    const emailChanged =
      emailGroupDibJoined !== (preferences.emailPreferences?.groupDibJoined ?? true) ||
      emailGroupDibLeft !== (preferences.emailPreferences?.groupDibLeft ?? true) ||
      emailGroupDibPurchased !== (preferences.emailPreferences?.groupDibPurchased ?? true) ||
      emailGroupDibDeadline !== (preferences.emailPreferences?.groupDibDeadline ?? true) ||
      emailContributionChanged !== (preferences.emailPreferences?.contributionChanged ?? true) ||
      emailPriceChanged !== (preferences.emailPreferences?.priceChanged ?? true);
    setHasChanges(paymentChanged || emailChanged);
  }, [
    preferences,
    venmo,
    paypal,
    zelle,
    cashapp,
    emailGroupDibJoined,
    emailGroupDibLeft,
    emailGroupDibPurchased,
    emailGroupDibDeadline,
    emailContributionChanged,
    emailPriceChanged,
  ]);

  const handleSave = () => {
    updatePreferences.mutate({
      paymentMethods: {
        venmo: venmo || undefined,
        paypal: paypal || undefined,
        zelle: zelle || undefined,
        cashapp: cashapp || undefined,
      },
      emailPreferences: {
        groupDibJoined: emailGroupDibJoined,
        groupDibLeft: emailGroupDibLeft,
        groupDibPurchased: emailGroupDibPurchased,
        groupDibDeadline: emailGroupDibDeadline,
        contributionChanged: emailContributionChanged,
        priceChanged: emailPriceChanged,
      },
    });
  };

  if (isLoading) {
    return (
      <Card id="group-dibs" className="scroll-mt-24">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
              <Users className="h-5 w-5 text-base-content/70" />
            </div>
            <div>
              <CardTitle>Group Dibs</CardTitle>
              <CardDescription>Payment methods and notification preferences</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="skeleton h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card id="group-dibs" className="scroll-mt-24">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
            <Users className="h-5 w-5 text-base-content/70" />
          </div>
          <div>
            <CardTitle>Group Dibs</CardTitle>
            <CardDescription>Payment methods and notification preferences for group gifting</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-8">
        {/* Payment Methods Section */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <DollarSign className="h-4 w-4 text-base-content/70" />
            <h3 className="font-medium">Payment Methods</h3>
          </div>
          <p className="text-sm text-base-content/60 mb-4">
            Share how group dib participants can pay you when you organize a group gift.
            These will be shown to other participants after they join.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="venmo">Venmo</Label>
              <Input
                id="venmo"
                placeholder="@username"
                value={venmo}
                onChange={(e) => setVenmo(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="paypal">PayPal</Label>
              <Input
                id="paypal"
                placeholder="email or @username"
                value={paypal}
                onChange={(e) => setPaypal(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="zelle">Zelle</Label>
              <Input
                id="zelle"
                placeholder="email or phone"
                value={zelle}
                onChange={(e) => setZelle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cashapp">Cash App</Label>
              <Input
                id="cashapp"
                placeholder="$cashtag"
                value={cashapp}
                onChange={(e) => setCashapp(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Email Preferences Section */}
        <div className="border-t border-base-300 pt-6">
          <div className="flex items-center gap-2 mb-4">
            <Mail className="h-4 w-4 text-base-content/70" />
            <h3 className="font-medium">Email Notifications</h3>
          </div>
          <p className="text-sm text-base-content/60 mb-4">
            Choose which group dib events trigger email notifications.
          </p>
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="checkbox checkbox-sm checkbox-primary"
                checked={emailGroupDibJoined}
                onChange={(e) => setEmailGroupDibJoined(e.target.checked)}
              />
              <span className="text-sm">When someone joins my group dib</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="checkbox checkbox-sm checkbox-primary"
                checked={emailGroupDibLeft}
                onChange={(e) => setEmailGroupDibLeft(e.target.checked)}
              />
              <span className="text-sm">When someone leaves my group dib</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="checkbox checkbox-sm checkbox-primary"
                checked={emailGroupDibPurchased}
                onChange={(e) => setEmailGroupDibPurchased(e.target.checked)}
              />
              <span className="text-sm">When a group dib I&apos;m in is marked as purchased</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="checkbox checkbox-sm checkbox-primary"
                checked={emailGroupDibDeadline}
                onChange={(e) => setEmailGroupDibDeadline(e.target.checked)}
              />
              <span className="text-sm">Deadline reminders for group dibs</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="checkbox checkbox-sm checkbox-primary"
                checked={emailContributionChanged}
                onChange={(e) => setEmailContributionChanged(e.target.checked)}
              />
              <span className="text-sm">When a participant changes their contribution</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="checkbox checkbox-sm checkbox-primary"
                checked={emailPriceChanged}
                onChange={(e) => setEmailPriceChanged(e.target.checked)}
              />
              <span className="text-sm">When item price changes affect my contribution</span>
            </label>
          </div>
        </div>

        {/* Save Button */}
        {hasChanges && (
          <div className="flex justify-end pt-4 border-t border-base-300">
            <Button
              onClick={handleSave}
              disabled={updatePreferences.isPending}
            >
              {updatePreferences.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
