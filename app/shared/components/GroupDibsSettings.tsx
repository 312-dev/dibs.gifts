'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Users, DollarSign, Mail, UserPlus, UserMinus, ShoppingCart, Clock, RefreshCw, TrendingDown } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Input,
  Label,
  Switch,
  FloatingSaveIndicator,
} from '@/shared/ui';
import { useAutoSave } from '@/lib/hooks/useAutoSave';

// Email notification type info for group dibs
const GROUP_DIB_EMAIL_TYPES = [
  {
    key: 'groupDibJoined',
    label: 'Participant Joined',
    description: 'When someone joins a group dib you organize',
    icon: UserPlus,
  },
  {
    key: 'groupDibLeft',
    label: 'Participant Left',
    description: 'When someone leaves a group dib you organize',
    icon: UserMinus,
  },
  {
    key: 'groupDibPurchased',
    label: 'Gift Purchased',
    description: 'When a group dib you participate in is marked as purchased',
    icon: ShoppingCart,
  },
  {
    key: 'groupDibDeadline',
    label: 'Deadline Reminders',
    description: 'Reminders before group dib contribution deadlines',
    icon: Clock,
  },
  {
    key: 'contributionChanged',
    label: 'Contribution Changed',
    description: 'When a participant changes their contribution amount',
    icon: RefreshCw,
  },
  {
    key: 'priceChanged',
    label: 'Price Impact',
    description: 'When item price changes affect your contribution',
    icon: TrendingDown,
  },
] as const;

type EmailPreferenceKey = typeof GROUP_DIB_EMAIL_TYPES[number]['key'];

export function GroupDibsSettings() {
  const utils = trpc.useUtils();
  const { data: preferences, isLoading } = trpc.user.getGroupDibPreferences.useQuery();
  const updatePreferences = trpc.user.updateGroupDibPreferences.useMutation({
    onSuccess: () => {
      utils.user.getGroupDibPreferences.invalidate();
    },
  });

  // Payment methods state
  const [venmo, setVenmo] = useState('');
  const [paypal, setPaypal] = useState('');
  const [zelle, setZelle] = useState('');
  const [cashapp, setCashapp] = useState('');

  // Email preferences state
  const [emailPrefs, setEmailPrefs] = useState<Record<EmailPreferenceKey, boolean>>({
    groupDibJoined: true,
    groupDibLeft: true,
    groupDibPurchased: true,
    groupDibDeadline: true,
    contributionChanged: true,
    priceChanged: true,
  });

  // Pending toggles for optimistic updates
  const [pendingToggles, setPendingToggles] = useState<Record<string, boolean>>({});

  // Load preferences
  useEffect(() => {
    if (preferences) {
      setVenmo(preferences.paymentMethods?.venmo || '');
      setPaypal(preferences.paymentMethods?.paypal || '');
      setZelle(preferences.paymentMethods?.zelle || '');
      setCashapp(preferences.paymentMethods?.cashapp || '');
      setEmailPrefs({
        groupDibJoined: preferences.emailPreferences?.groupDibJoined ?? true,
        groupDibLeft: preferences.emailPreferences?.groupDibLeft ?? true,
        groupDibPurchased: preferences.emailPreferences?.groupDibPurchased ?? true,
        groupDibDeadline: preferences.emailPreferences?.groupDibDeadline ?? true,
        contributionChanged: preferences.emailPreferences?.contributionChanged ?? true,
        priceChanged: preferences.emailPreferences?.priceChanged ?? true,
      });
    }
  }, [preferences]);

  // Memoized payment methods data for auto-save
  const paymentMethodsData = useMemo(
    () => ({
      venmo,
      paypal,
      zelle,
      cashapp,
    }),
    [venmo, paypal, zelle, cashapp]
  );

  // Auto-save callback for payment methods
  const savePaymentMethods = useCallback(
    async (data: typeof paymentMethodsData) => {
      await updatePreferences.mutateAsync({
        paymentMethods: {
          venmo: data.venmo || undefined,
          paypal: data.paypal || undefined,
          zelle: data.zelle || undefined,
          cashapp: data.cashapp || undefined,
        },
        emailPreferences: emailPrefs,
      });
    },
    [updatePreferences, emailPrefs]
  );

  // Auto-save for payment methods
  const paymentSaveStatus = useAutoSave({
    data: paymentMethodsData,
    onSave: savePaymentMethods,
    delay: 1000,
    enabled: !!preferences,
  });

  // Handle email preference toggle with optimistic update
  const handleEmailToggle = async (key: EmailPreferenceKey, checked: boolean) => {
    setPendingToggles((prev) => ({ ...prev, [key]: checked }));
    const newEmailPrefs = { ...emailPrefs, [key]: checked };
    setEmailPrefs(newEmailPrefs);

    try {
      await updatePreferences.mutateAsync({
        paymentMethods: {
          venmo: venmo || undefined,
          paypal: paypal || undefined,
          zelle: zelle || undefined,
          cashapp: cashapp || undefined,
        },
        emailPreferences: newEmailPrefs,
      });
    } finally {
      setPendingToggles((prev) => {
        const { [key]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  // Get effective email pref value (optimistic)
  const getEmailPrefValue = (key: EmailPreferenceKey) => {
    if (pendingToggles[key] !== undefined) {
      return pendingToggles[key];
    }
    return emailPrefs[key];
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
    <>
      <Card id="group-dibs" className="scroll-mt-24">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
              <DollarSign className="h-5 w-5 text-base-content/70" />
            </div>
            <div>
              <CardTitle>Group Dibs Payment Methods</CardTitle>
              <CardDescription>Share how participants can pay you when you organize a group gift</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="venmo">Venmo</Label>
            <Input
              id="venmo"
              placeholder="@username"
              value={venmo}
              onChange={(e) => setVenmo(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="paypal">PayPal</Label>
            <Input
              id="paypal"
              placeholder="email or @username"
              value={paypal}
              onChange={(e) => setPaypal(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="zelle">Zelle</Label>
            <Input
              id="zelle"
              placeholder="email or phone"
              value={zelle}
              onChange={(e) => setZelle(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="cashapp">Cash App</Label>
            <Input
              id="cashapp"
              placeholder="$cashtag"
              value={cashapp}
              onChange={(e) => setCashapp(e.target.value)}
            />
          </div>
          <p className="text-xs text-base-content/60">
            These will be shown to other participants after they join your group dibs.
          </p>
        </CardContent>
      </Card>

      {/* Group Dibs Email Notifications */}
      <Card id="group-dibs-emails" className="scroll-mt-24">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
              <Mail className="h-5 w-5 text-base-content/70" />
            </div>
            <div>
              <CardTitle>Group Dibs Email Notifications</CardTitle>
              <CardDescription>Choose which group dib events trigger email notifications</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {GROUP_DIB_EMAIL_TYPES.map((emailType) => {
            const Icon = emailType.icon;
            const enabled = getEmailPrefValue(emailType.key);
            const isPending = pendingToggles[emailType.key] !== undefined;

            return (
              <div
                key={emailType.key}
                className="flex items-center justify-between rounded-lg border border-base-300 bg-base-100 p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-base-200 p-2 text-base-content/70">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="font-medium">{emailType.label}</span>
                    <p className="text-sm text-base-content/60">{emailType.description}</p>
                  </div>
                </div>
                <Switch
                  checked={enabled}
                  onCheckedChange={(checked) => handleEmailToggle(emailType.key, checked)}
                  disabled={isPending}
                  className={enabled ? 'toggle-primary' : ''}
                />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Floating save indicator for payment methods */}
      <FloatingSaveIndicator
        status={paymentSaveStatus.status}
        error={paymentSaveStatus.error}
      />
    </>
  );
}
