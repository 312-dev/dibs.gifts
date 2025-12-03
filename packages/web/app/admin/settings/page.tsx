'use client';

import {
  Settings,
  Shield,
  Database,
  Mail,
  Globe,
  AlertCircle,
  Lock,
  Clock,
} from 'lucide-react';

/**
 * Admin Settings Page
 *
 * This page is a placeholder for system settings that would typically include:
 * - Email configuration
 * - Database maintenance
 * - Security settings
 * - System-wide feature toggles
 *
 * Currently, these settings are managed via environment variables.
 */
export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">System Settings</h2>
        <p className="text-base-content/60 mt-1">
          Configure system-wide settings (Super Admin only)
        </p>
      </div>

      {/* Info notice */}
      <div className="alert alert-info">
        <AlertCircle className="h-5 w-5" />
        <div>
          <p className="font-medium">Environment-Based Configuration</p>
          <p className="text-sm">
            Most system settings are currently managed via environment variables for security.
            This page provides visibility into the current configuration.
          </p>
        </div>
      </div>

      {/* Settings sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Security Settings */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body pb-0">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Security</h3>
            </div>
          </div>
          <div className="card-body space-y-4">
            <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
              <div className="flex items-center gap-3">
                <Lock className="h-4 w-4 text-base-content/50" />
                <div>
                  <p className="font-medium text-sm">Admin Re-authentication</p>
                  <p className="text-xs text-base-content/60">Required for sensitive operations</p>
                </div>
              </div>
              <span className="badge badge-success badge-sm">Enabled</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-base-content/50" />
                <div>
                  <p className="font-medium text-sm">Elevation Duration</p>
                  <p className="text-xs text-base-content/60">Time before re-authentication required</p>
                </div>
              </div>
              <span className="badge badge-ghost badge-sm">15 minutes</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
              <div className="flex items-center gap-3">
                <Shield className="h-4 w-4 text-base-content/50" />
                <div>
                  <p className="font-medium text-sm">Audit Logging</p>
                  <p className="text-xs text-base-content/60">All admin actions are logged</p>
                </div>
              </div>
              <span className="badge badge-success badge-sm">Enabled</span>
            </div>
          </div>
        </div>

        {/* Database Settings */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body pb-0">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Database</h3>
            </div>
          </div>
          <div className="card-body space-y-4">
            <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
              <div className="flex items-center gap-3">
                <Database className="h-4 w-4 text-base-content/50" />
                <div>
                  <p className="font-medium text-sm">Database Type</p>
                  <p className="text-xs text-base-content/60">Primary database engine</p>
                </div>
              </div>
              <span className="badge badge-ghost badge-sm">PostgreSQL</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-base-content/50" />
                <div>
                  <p className="font-medium text-sm">GDPR Deletion Grace Period</p>
                  <p className="text-xs text-base-content/60">Time before permanent deletion</p>
                </div>
              </div>
              <span className="badge badge-ghost badge-sm">30 days</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-base-content/50" />
                <div>
                  <p className="font-medium text-sm">Birthday Wishlist Cleanup</p>
                  <p className="text-xs text-base-content/60">Auto-cleanup after birthday</p>
                </div>
              </div>
              <span className="badge badge-success badge-sm">Enabled</span>
            </div>
          </div>
        </div>

        {/* Email Settings */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body pb-0">
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Email</h3>
            </div>
          </div>
          <div className="card-body space-y-4">
            <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-base-content/50" />
                <div>
                  <p className="font-medium text-sm">Email Provider</p>
                  <p className="text-xs text-base-content/60">Transactional email service</p>
                </div>
              </div>
              <span className="badge badge-ghost badge-sm">SMTP</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-base-content/50" />
                <div>
                  <p className="font-medium text-sm">From Address</p>
                  <p className="text-xs text-base-content/60">Default sender address</p>
                </div>
              </div>
              <span className="badge badge-ghost badge-sm font-mono text-xs">
                {process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@dib.gifts'}
              </span>
            </div>
          </div>
        </div>

        {/* Application Settings */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body pb-0">
            <div className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Application</h3>
            </div>
          </div>
          <div className="card-body space-y-4">
            <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
              <div className="flex items-center gap-3">
                <Globe className="h-4 w-4 text-base-content/50" />
                <div>
                  <p className="font-medium text-sm">Environment</p>
                  <p className="text-xs text-base-content/60">Current deployment environment</p>
                </div>
              </div>
              <span
                className={`badge badge-sm ${
                  process.env.NODE_ENV === 'production' ? 'badge-success' : 'badge-warning'
                }`}
              >
                {process.env.NODE_ENV}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
              <div className="flex items-center gap-3">
                <Settings className="h-4 w-4 text-base-content/50" />
                <div>
                  <p className="font-medium text-sm">Privacy Mode</p>
                  <p className="text-xs text-base-content/60">User data protection level</p>
                </div>
              </div>
              <span className="badge badge-success badge-sm">GDPR Compliant</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
              <div className="flex items-center gap-3">
                <Shield className="h-4 w-4 text-base-content/50" />
                <div>
                  <p className="font-medium text-sm">Support Code System</p>
                  <p className="text-xs text-base-content/60">Privacy-preserving admin access</p>
                </div>
              </div>
              <span className="badge badge-success badge-sm">Enabled</span>
            </div>
          </div>
        </div>
      </div>

      {/* Future settings notice */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-base-200 rounded-lg">
              <Settings className="h-6 w-6 text-base-content/50" />
            </div>
            <div>
              <h4 className="font-semibold">Configuration Management</h4>
              <p className="text-sm text-base-content/60 mt-1">
                System settings are currently managed through environment variables for security.
                A web-based configuration interface may be added in the future for settings that
                don&apos;t require application restarts.
              </p>
              <p className="text-sm text-base-content/60 mt-2">
                To modify settings, update the environment variables and redeploy the application.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
