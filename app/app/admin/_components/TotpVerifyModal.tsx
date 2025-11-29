'use client';

import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Shield, Key, Loader2, AlertTriangle, Lock } from 'lucide-react';
import { notifications } from '@/shared/lib/toast';

interface TotpVerifyModalProps {
  opened: boolean;
  onClose: () => void;
  onVerified: () => void;
  lockedUntil?: Date | null;
}

/**
 * Modal for verifying TOTP code after inactivity timeout.
 * Shows lockout status if too many failed attempts.
 */
export function TotpVerifyModal({
  opened,
  onClose,
  onVerified,
  lockedUntil: initialLockedUntil,
}: TotpVerifyModalProps) {
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [lockedUntil, setLockedUntil] = useState<Date | null>(initialLockedUntil || null);

  const utils = trpc.useUtils();
  const verifyTwoFa = trpc.admin.verifyTwoFa.useMutation();

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) {
      notifications.error('Please enter a 6-digit code');
      return;
    }

    // Check if currently locked
    if (lockedUntil && new Date() < lockedUntil) {
      const remaining = Math.ceil((lockedUntil.getTime() - Date.now()) / 1000 / 60);
      notifications.error(`Account locked. Try again in ${remaining} minutes.`);
      return;
    }

    setIsLoading(true);
    try {
      await verifyTwoFa.mutateAsync({ code });
      utils.admin.getTwoFaStatus.invalidate();
      utils.admin.checkElevation.invalidate();
      notifications.success('Identity verified');
      setCode('');
      onVerified();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid code';
      notifications.error(message);

      // Check if response indicates lockout
      if (message.includes('locked') || message.includes('Too many')) {
        // Refetch status to get updated lockout time
        utils.admin.getTwoFaStatus.invalidate();
      }
    } finally {
      setIsLoading(false);
    }
  }, [code, lockedUntil, verifyTwoFa, utils, onVerified]);

  const handleCodeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setCode(value);
  }, []);

  if (!opened) return null;

  const isLocked = lockedUntil && new Date() < lockedUntil;
  const lockRemainingMinutes = isLocked
    ? Math.ceil((lockedUntil.getTime() - Date.now()) / 1000 / 60)
    : 0;

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold">Verify Your Identity</h3>
        </div>

        {/* Session expired warning */}
        <div className="alert alert-warning mb-4">
          <AlertTriangle className="h-4 w-4" />
          <span className="text-sm">Your 2FA session has expired. Please verify to continue.</span>
        </div>

        {/* Locked state */}
        {isLocked ? (
          <div className="space-y-4">
            <div className="flex flex-col items-center py-6">
              <div className="p-3 bg-error/20 rounded-full mb-4">
                <Lock className="h-8 w-8 text-error" />
              </div>
              <h4 className="text-lg font-semibold mb-2">Account Temporarily Locked</h4>
              <p className="text-center text-base-content/60 text-sm">
                Too many failed verification attempts.
                Please wait {lockRemainingMinutes} minute{lockRemainingMinutes !== 1 ? 's' : ''} before trying again.
              </p>
            </div>

            <div className="flex justify-end">
              <button className="btn btn-ghost" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Shield className="h-5 w-5 text-primary" />
              </div>
              <div className="text-sm">
                <p className="font-medium">Two-Factor Authentication</p>
                <p className="text-base-content/60">
                  Enter the code from your authenticator app.
                </p>
              </div>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Verification Code</span>
              </label>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/50" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={handleCodeChange}
                  placeholder="000000"
                  className="input input-bordered w-full pl-10 text-center text-xl tracking-widest font-mono"
                  autoFocus
                  disabled={isLoading}
                  maxLength={6}
                />
              </div>
              <label className="label">
                <span className="label-text-alt text-base-content/50">
                  Codes refresh every 30 seconds
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={onClose}
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isLoading || code.length !== 6}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  'Verify'
                )}
              </button>
            </div>
          </form>
        )}
      </div>
      <div className="modal-backdrop">
        <button>close</button>
      </div>
    </div>
  );
}
