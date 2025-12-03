'use client';

import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Shield, Lock, AlertTriangle, Loader2, X, Mail, Key } from 'lucide-react';
import { notifications } from '@/shared/lib/toast';

interface ElevationModalProps {
  opened: boolean;
  onClose: () => void;
  onElevated: () => void;
  title?: string;
  description?: string;
}

type Step = 'initial' | 'password' | 'code_sent' | 'enter_code';

/**
 * Modal for re-authentication before sensitive admin operations.
 * Handles both password-based and magic-link-only admin accounts.
 */
export function ElevationModal({
  opened,
  onClose,
  onElevated,
  title = 'Confirm Your Identity',
  description = 'This action requires re-authentication for security.',
}: ElevationModalProps) {
  const [step, setStep] = useState<Step>('initial');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [codeExpiresAt, setCodeExpiresAt] = useState<Date | null>(null);

  const utils = trpc.useUtils();

  const requestElevation = trpc.admin.requestElevation.useMutation();
  const confirmElevation = trpc.admin.confirmElevation.useMutation();
  const requestElevationCode = trpc.admin.requestElevationCode.useMutation();
  const confirmElevationCode = trpc.admin.confirmElevationCode.useMutation();

  const handleInitial = useCallback(async () => {
    setIsLoading(true);
    try {
      const { requiresPassword } = await requestElevation.mutateAsync();
      if (requiresPassword) {
        setStep('password');
      } else {
        // No password - request email verification code
        const result = await requestElevationCode.mutateAsync();
        setCodeExpiresAt(new Date(result.expiresAt));
        setStep('code_sent');
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to initiate verification';
      notifications.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [requestElevation, requestElevationCode]);

  const handlePasswordSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!password.trim()) {
        notifications.error('Please enter your password');
        return;
      }
      setIsLoading(true);
      try {
        await confirmElevation.mutateAsync({ password });
        utils.admin.checkElevation.invalidate();
        notifications.success('Identity confirmed');
        resetAndClose();
        onElevated();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Invalid password';
        notifications.error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [password, confirmElevation, utils.admin.checkElevation, onElevated]
  );

  const handleCodeSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (code.length !== 6) {
        notifications.error('Please enter the 6-digit code');
        return;
      }
      setIsLoading(true);
      try {
        await confirmElevationCode.mutateAsync({ code });
        utils.admin.checkElevation.invalidate();
        notifications.success('Identity confirmed');
        resetAndClose();
        onElevated();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Invalid or expired code';
        notifications.error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [code, confirmElevationCode, utils.admin.checkElevation, onElevated]
  );

  const handleResendCode = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await requestElevationCode.mutateAsync();
      setCodeExpiresAt(new Date(result.expiresAt));
      setCode('');
      notifications.success('New code sent to your email');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to resend code';
      notifications.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [requestElevationCode]);

  const resetAndClose = useCallback(() => {
    setStep('initial');
    setPassword('');
    setCode('');
    setCodeExpiresAt(null);
    onClose();
  }, [onClose]);

  if (!opened) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold">{title}</h3>
          <button onClick={resetAndClose} className="btn btn-sm btn-circle btn-ghost">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Warning banner */}
        <div className="alert alert-warning mb-4">
          <AlertTriangle className="h-4 w-4" />
          <span className="text-sm">{description}</span>
        </div>

        {/* Initial step - checking auth type */}
        {step === 'initial' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Shield className="h-5 w-5 text-primary" />
              </div>
              <div className="text-sm">
                <p className="font-medium">Security Verification</p>
                <p className="text-base-content/60">
                  Click continue to verify your identity.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={resetAndClose}
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleInitial}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Checking...
                  </>
                ) : (
                  'Continue'
                )}
              </button>
            </div>
          </div>
        )}

        {/* Password step */}
        {step === 'password' && (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Lock className="h-5 w-5 text-primary" />
              </div>
              <div className="text-sm">
                <p className="font-medium">Password Required</p>
                <p className="text-base-content/60">
                  Enter your password to continue.
                </p>
              </div>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Password</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/50" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input input-bordered w-full pl-10"
                  autoFocus
                  disabled={isLoading}
                />
              </div>
              <label className="label">
                <span className="label-text-alt text-base-content/50">
                  Your session will be elevated for 15 minutes
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setStep('initial')}
                disabled={isLoading}
              >
                Back
              </button>
              <button type="submit" className="btn btn-primary" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  'Confirm'
                )}
              </button>
            </div>
          </form>
        )}

        {/* Code sent step */}
        {step === 'code_sent' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-success/10 rounded-lg border border-success/20">
              <div className="p-2 bg-success/20 rounded-lg">
                <Mail className="h-5 w-5 text-success" />
              </div>
              <div className="text-sm">
                <p className="font-medium text-success">Code Sent!</p>
                <p className="text-base-content/60">
                  Check your email for a 6-digit verification code.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={resetAndClose}
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={() => setStep('enter_code')}
                disabled={isLoading}
              >
                Enter Code
              </button>
            </div>
          </div>
        )}

        {/* Enter code step */}
        {step === 'enter_code' && (
          <form onSubmit={handleCodeSubmit} className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Key className="h-5 w-5 text-primary" />
              </div>
              <div className="text-sm">
                <p className="font-medium">Enter Verification Code</p>
                <p className="text-base-content/60">
                  Enter the 6-digit code from your email.
                </p>
              </div>
            </div>

            <div className="form-control">
              <label className="label">
                <span className="label-text">Verification Code</span>
              </label>
              <input
                type="text"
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
                  {codeExpiresAt && (
                    <>Code expires at {codeExpiresAt.toLocaleTimeString()}</>
                  )}
                </span>
                <button
                  type="button"
                  className="label-text-alt link link-primary"
                  onClick={handleResendCode}
                  disabled={isLoading}
                >
                  Resend code
                </button>
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setStep('code_sent')}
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
                  'Confirm'
                )}
              </button>
            </div>
          </form>
        )}
      </div>
      <div className="modal-backdrop" onClick={resetAndClose}>
        <button>close</button>
      </div>
    </div>
  );
}
