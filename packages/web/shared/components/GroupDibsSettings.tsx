'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { DollarSign } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Input,
  Label,
  FloatingSaveIndicator,
} from '@/shared/ui';
import { useAutoSave } from '@/lib/hooks/useAutoSave';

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

  // Load preferences
  useEffect(() => {
    if (preferences) {
      setVenmo(preferences.paymentMethods?.venmo || '');
      setPaypal(preferences.paymentMethods?.paypal || '');
      setZelle(preferences.paymentMethods?.zelle || '');
      setCashapp(preferences.paymentMethods?.cashapp || '');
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
        // Preserve existing email preferences
        emailPreferences: preferences?.emailPreferences,
      });
    },
    [updatePreferences, preferences?.emailPreferences]
  );

  // Auto-save for payment methods
  const paymentSaveStatus = useAutoSave({
    data: paymentMethodsData,
    onSave: savePaymentMethods,
    delay: 1000,
    enabled: !!preferences,
  });

  if (isLoading) {
    return (
      <Card id="group-dibs" className="scroll-mt-24">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
              <DollarSign className="h-5 w-5 text-base-content/70" />
            </div>
            <div>
              <CardTitle>Group Dibs Payment Methods</CardTitle>
              <CardDescription>Share how participants can pay you</CardDescription>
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
              size="sm"
            />
          </div>
          <div>
            <Label htmlFor="paypal">PayPal</Label>
            <Input
              id="paypal"
              placeholder="email or @username"
              value={paypal}
              onChange={(e) => setPaypal(e.target.value)}
              size="sm"
            />
          </div>
          <div>
            <Label htmlFor="zelle">Zelle</Label>
            <Input
              id="zelle"
              placeholder="email or phone"
              value={zelle}
              onChange={(e) => setZelle(e.target.value)}
              size="sm"
            />
          </div>
          <div>
            <Label htmlFor="cashapp">Cash App</Label>
            <Input
              id="cashapp"
              placeholder="$cashtag"
              value={cashapp}
              onChange={(e) => setCashapp(e.target.value)}
              size="sm"
            />
          </div>
          <p className="text-xs text-base-content/60">
            These will be shown to other participants after they join your group dibs.
          </p>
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
