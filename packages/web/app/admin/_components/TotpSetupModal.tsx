'use client';

import { useState, useCallback, useEffect } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Smartphone, Key, Loader2, X, CheckCircle2, Copy, Eye, EyeOff } from 'lucide-react';
import { notifications } from '@/shared/lib/toast';

interface TotpSetupModalProps {
  opened: boolean;
  onClose: () => void;
  onSetupComplete: () => void;
}

type Step = 'qr_code' | 'verify' | 'success';

/**
 * Modal for setting up TOTP-based 2FA.
 * Displays QR code for authenticator app setup and verifies first code.
 */
export function TotpSetupModal({
  opened,
  onClose,
  onSetupComplete,
}: TotpSetupModalProps) {
  const [step, setStep] = useState<Step>('qr_code');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [setupData, setSetupData] = useState<{
    qrCodeDataUrl: string;
    secretFormatted: string;
  } | null>(null);

  const utils = trpc.useUtils();
  const startSetup = trpc.admin.startTwoFaSetup.useMutation();
  const completeSetup = trpc.admin.completeTwoFaSetup.useMutation();

  // Fetch QR code when modal opens
  useEffect(() => {
    if (opened && !setupData) {
      setIsLoading(true);
      startSetup.mutateAsync()
        .then((data) => {
          // Map API response to component state
          setSetupData({
            qrCodeDataUrl: data.qrCode,
            secretFormatted: data.secret,
          });
        })
        .catch((error) => {
          const message = error instanceof Error ? error.message : 'Failed to start 2FA setup';
          notifications.error(message);
          onClose();
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [opened, setupData, startSetup, onClose]);

  const handleCopySecret = useCallback(async () => {
    if (!setupData) return;
    try {
      // Remove spaces for copying
      await navigator.clipboard.writeText(setupData.secretFormatted.replace(/\s/g, ''));
      notifications.success('Secret copied to clipboard');
    } catch {
      notifications.error('Failed to copy secret');
    }
  }, [setupData]);

  const handleVerifyCode = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) {
      notifications.error('Please enter a 6-digit code');
      return;
    }

    setIsLoading(true);
    try {
      await completeSetup.mutateAsync({ code });
      setStep('success');
      utils.admin.getTwoFaStatus.invalidate();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid code';
      notifications.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [code, completeSetup, utils.admin.getTwoFaStatus]);

  const handleComplete = useCallback(() => {
    setStep('qr_code');
    setCode('');
    setSetupData(null);
    onSetupComplete();
    onClose();
  }, [onSetupComplete, onClose]);

  const handleClose = useCallback(() => {
    // Only allow close on success step or if user confirms
    if (step === 'success') {
      handleComplete();
    } else {
      // Reset state on close
      setStep('qr_code');
      setCode('');
      setSetupData(null);
      onClose();
    }
  }, [step, handleComplete, onClose]);

  if (!opened) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-md">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold">Set Up Two-Factor Authentication</h3>
          {step !== 'success' && (
            <button onClick={handleClose} className="btn btn-sm btn-circle btn-ghost">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Loading state */}
        {isLoading && step === 'qr_code' && !setupData && (
          <div className="flex flex-col items-center justify-center py-8">
            <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
            <p className="text-base-content/60">Generating QR code...</p>
          </div>
        )}

        {/* QR Code step */}
        {step === 'qr_code' && setupData && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Smartphone className="h-5 w-5 text-primary" />
              </div>
              <div className="text-sm">
                <p className="font-medium">Scan with Authenticator App</p>
                <p className="text-base-content/60">
                  Use Google Authenticator, Authy, or similar app.
                </p>
              </div>
            </div>

            {/* QR Code */}
            <div className="flex justify-center p-4 bg-white rounded-lg">
              <img
                src={setupData.qrCodeDataUrl}
                alt="TOTP QR Code"
                className="w-48 h-48"
              />
            </div>

            {/* Manual entry secret */}
            <div className="collapse collapse-arrow bg-base-200 rounded-lg">
              <input type="checkbox" />
              <div className="collapse-title font-medium text-sm">
                Can&apos;t scan? Enter code manually
              </div>
              <div className="collapse-content">
                <div className="flex items-center gap-2 p-2 bg-base-100 rounded">
                  <code className="flex-1 text-sm font-mono break-all">
                    {showSecret ? setupData.secretFormatted : '•••• •••• •••• ••••'}
                  </code>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm btn-square"
                    onClick={() => setShowSecret(!showSecret)}
                    title={showSecret ? 'Hide secret' : 'Show secret'}
                  >
                    {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm btn-square"
                    onClick={handleCopySecret}
                    title="Copy secret"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleClose}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={() => setStep('verify')}
              >
                I&apos;ve scanned it
              </button>
            </div>
          </div>
        )}

        {/* Verify step */}
        {step === 'verify' && (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Key className="h-5 w-5 text-primary" />
              </div>
              <div className="text-sm">
                <p className="font-medium">Enter Verification Code</p>
                <p className="text-base-content/60">
                  Enter the 6-digit code from your authenticator app.
                </p>
              </div>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Verification Code</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="input input-bordered w-full text-center text-2xl tracking-widest font-mono"
                autoFocus
                disabled={isLoading}
                maxLength={6}
              />
              <label className="label">
                <span className="label-text-alt text-base-content/50">
                  This verifies your authenticator is set up correctly
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setStep('qr_code')}
                disabled={isLoading}
              >
                Back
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
                  'Verify & Enable'
                )}
              </button>
            </div>
          </form>
        )}

        {/* Success step */}
        {step === 'success' && (
          <div className="space-y-4">
            <div className="flex flex-col items-center py-4">
              <div className="p-3 bg-success/20 rounded-full mb-4">
                <CheckCircle2 className="h-8 w-8 text-success" />
              </div>
              <h4 className="text-lg font-semibold mb-2">2FA Enabled!</h4>
              <p className="text-center text-base-content/60 text-sm">
                Two-factor authentication is now enabled for your admin account.
                You&apos;ll need to enter a code from your authenticator app when accessing admin features.
              </p>
            </div>

            <div className="alert alert-warning">
              <span className="text-sm">
                Make sure to keep your authenticator app accessible. If you lose access,
                you&apos;ll need to contact another administrator.
              </span>
            </div>

            <div className="flex justify-end">
              <button className="btn btn-primary" onClick={handleComplete}>
                Done
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="modal-backdrop" onClick={step === 'success' ? handleComplete : undefined}>
        <button>close</button>
      </div>
    </div>
  );
}
