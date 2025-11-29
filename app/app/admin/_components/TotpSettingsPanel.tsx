'use client';

import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Shield, Key, Loader2, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { notifications } from '@/shared/lib/toast';
import { TotpSetupModal } from './TotpSetupModal';

interface TotpSettingsPanelProps {
  className?: string;
}

/**
 * Settings panel for viewing and managing 2FA configuration.
 * Shows current status and allows reset with code verification.
 */
export function TotpSettingsPanel({ className }: TotpSettingsPanelProps) {
  const [showResetModal, setShowResetModal] = useState(false);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const utils = trpc.useUtils();
  const { data: status, isLoading } = trpc.admin.getTwoFaStatus.useQuery();
  const resetTwoFa = trpc.admin.resetTwoFa.useMutation();

  const handleReset = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetCode.length !== 6) {
      notifications.error('Please enter your current 6-digit code');
      return;
    }

    setIsResetting(true);
    try {
      await resetTwoFa.mutateAsync({ currentCode: resetCode });
      notifications.success('2FA has been reset');
      utils.admin.getTwoFaStatus.invalidate();
      setShowResetModal(false);
      setResetCode('');
      // Show setup modal to set up new 2FA
      setShowSetupModal(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to reset 2FA';
      notifications.error(message);
    } finally {
      setIsResetting(false);
    }
  }, [resetCode, resetTwoFa, utils.admin.getTwoFaStatus]);

  const handleSetupComplete = useCallback(() => {
    utils.admin.getTwoFaStatus.invalidate();
  }, [utils.admin.getTwoFaStatus]);

  if (isLoading) {
    return (
      <div className={`card bg-base-100 border border-base-300 ${className}`}>
        <div className="card-body">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        </div>
      </div>
    );
  }

  const isEnabled = status?.isEnabled ?? false;
  const setupDate = status?.enabledAt ? new Date(status.enabledAt) : null;

  return (
    <>
      <div className={`card bg-base-100 border border-base-300 ${className}`}>
        <div className="card-body">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Two-Factor Authentication</h3>
              <p className="text-sm text-base-content/60">
                Secure your admin account with an authenticator app
              </p>
            </div>
          </div>

          {/* Status */}
          <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg mb-4">
            <div className="flex items-center gap-2">
              {isEnabled ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-success" />
                  <span className="font-medium">Enabled</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-5 w-5 text-warning" />
                  <span className="font-medium">Not Enabled</span>
                </>
              )}
            </div>
            {setupDate && (
              <span className="text-sm text-base-content/60">
                Set up on {setupDate.toLocaleDateString()}
              </span>
            )}
          </div>

          {/* Actions */}
          {isEnabled ? (
            <div className="space-y-3">
              <p className="text-sm text-base-content/60">
                To change your authenticator app, you&apos;ll need to verify with your current code first.
              </p>
              <button
                className="btn btn-outline btn-sm gap-2"
                onClick={() => setShowResetModal(true)}
              >
                <RefreshCw className="h-4 w-4" />
                Reset 2FA
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="alert alert-warning">
                <AlertTriangle className="h-4 w-4" />
                <span className="text-sm">
                  2FA is required for all admin accounts. Please set it up to continue using admin features.
                </span>
              </div>
              <button
                className="btn btn-primary gap-2"
                onClick={() => setShowSetupModal(true)}
              >
                <Shield className="h-4 w-4" />
                Set Up 2FA
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Reset confirmation modal */}
      {showResetModal && (
        <div className="modal modal-open">
          <div className="modal-box max-w-sm">
            <h3 className="text-lg font-bold mb-4">Reset Two-Factor Authentication</h3>

            <div className="alert alert-warning mb-4">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm">
                This will disable your current 2FA. You&apos;ll need to set it up again immediately.
              </span>
            </div>

            <form onSubmit={handleReset} className="space-y-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Current Verification Code</span>
                </label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/50" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="input input-bordered w-full pl-10 text-center text-xl tracking-widest font-mono"
                    autoFocus
                    disabled={isResetting}
                    maxLength={6}
                  />
                </div>
                <label className="label">
                  <span className="label-text-alt text-base-content/50">
                    Enter the code from your current authenticator
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setShowResetModal(false);
                    setResetCode('');
                  }}
                  disabled={isResetting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-warning"
                  disabled={isResetting || resetCode.length !== 6}
                >
                  {isResetting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Resetting...
                    </>
                  ) : (
                    'Reset & Set Up New'
                  )}
                </button>
              </div>
            </form>
          </div>
          <div className="modal-backdrop" onClick={() => {
            setShowResetModal(false);
            setResetCode('');
          }}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Setup modal */}
      <TotpSetupModal
        opened={showSetupModal}
        onClose={() => setShowSetupModal(false)}
        onSetupComplete={handleSetupComplete}
      />
    </>
  );
}
