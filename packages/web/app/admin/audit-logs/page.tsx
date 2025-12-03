'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow, format } from 'date-fns';
import { AuditAction } from '@/shared/types/audit-action';
import {
  FileText,
  Filter,
  ChevronLeft,
  ChevronRight,
  User,
  Key,
  AlertCircle,
  Trash2,
  Mail,
  Settings,
  Users,
  TicketCheck,
} from 'lucide-react';

// Group audit actions by category
const actionCategories: Record<string, AuditAction[]> = {
  Authentication: [AuditAction.ADMIN_LOGIN, AuditAction.ADMIN_ELEVATED],
  'Support Codes': [
    AuditAction.SUPPORT_CODE_GENERATED,
    AuditAction.SUPPORT_CODE_REDEEMED,
    AuditAction.SUPPORT_CODE_REVOKED,
  ],
  'User Management': [
    AuditAction.USER_VIEWED,
    AuditAction.USER_CONTACTED,
    AuditAction.USER_SUSPENDED,
    AuditAction.USER_UNSUSPENDED,
    AuditAction.USER_PASSWORD_REMOVED,
    AuditAction.USER_ADDRESS_CLEARED,
    AuditAction.USER_ADDRESS_SET,
    AuditAction.USER_PAYMENT_METHODS_CLEARED,
    AuditAction.USER_EMAIL_TEMPLATE_SENT,
    AuditAction.USER_ROLE_CHANGED,
    AuditAction.USER_FORCE_DELETED,
    AuditAction.USER_SESSION_TERMINATED,
    AuditAction.USER_ALL_SESSIONS_TERMINATED,
  ],
  Content: [AuditAction.ITEM_DELETED, AuditAction.COMMENT_DELETED, AuditAction.WISHLIST_DELETED],
  Groups: [
    AuditAction.GROUP_VIEWED,
    AuditAction.GROUP_DISSOLVED,
    AuditAction.GROUP_MEMBER_REMOVED,
    AuditAction.GROUP_INVITE_REVOKED,
  ],
  System: [AuditAction.BULK_EMAIL_SENT, AuditAction.SYSTEM_SETTING_CHANGED],
};

function getActionIcon(action: AuditAction) {
  if (action.startsWith('ADMIN_')) return <Key className="h-4 w-4" />;
  if (action.startsWith('SUPPORT_CODE_')) return <TicketCheck className="h-4 w-4" />;
  if (action.startsWith('USER_')) return <User className="h-4 w-4" />;
  if (action.startsWith('GROUP_')) return <Users className="h-4 w-4" />;
  if (action.includes('DELETED')) return <Trash2 className="h-4 w-4" />;
  if (action === 'BULK_EMAIL_SENT') return <Mail className="h-4 w-4" />;
  return <Settings className="h-4 w-4" />;
}

function getActionColor(action: AuditAction): string {
  if (action.includes('SUSPENDED') || action.includes('DELETED') || action.includes('REVOKED')) {
    return 'text-error';
  }
  if (action.includes('UNSUSPENDED') || action.includes('REDEEMED')) {
    return 'text-success';
  }
  if (action.includes('VIEWED') || action.includes('LOGIN')) {
    return 'text-info';
  }
  return 'text-warning';
}

function formatActionLabel(action: AuditAction): string {
  return action
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase());
}

export default function AdminAuditLogsPage() {
  const [actionFilter, setActionFilter] = useState<AuditAction | undefined>();
  const [page, setPage] = useState(0);
  const pageSize = 30;

  const { data: logs, isLoading } = trpc.admin.getAuditLogs.useQuery({
    cursor: page * pageSize,
    limit: pageSize,
    action: actionFilter,
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Audit Logs</h2>
        <p className="text-base-content/60 mt-1">
          Complete history of all admin actions
        </p>
      </div>

      {/* Filters */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body p-4">
          <div className="flex flex-wrap gap-2 items-center">
            <Filter className="h-4 w-4 text-base-content/50" />
            <select
              className="select select-bordered select-sm"
              value={actionFilter || ''}
              onChange={(e) => {
                setActionFilter(e.target.value ? (e.target.value as AuditAction) : undefined);
                setPage(0);
              }}
            >
              <option value="">All Actions</option>
              {Object.entries(actionCategories).map(([category, actions]) => (
                <optgroup key={category} label={category}>
                  {actions.map((action) => (
                    <option key={action} value={action}>
                      {formatActionLabel(action)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            {actionFilter && (
              <button
                className="btn btn-ghost btn-xs"
                onClick={() => {
                  setActionFilter(undefined);
                  setPage(0);
                }}
              >
                Clear filter
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Logs */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body pb-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Activity Log</h3>
              {logs && <span className="badge badge-ghost badge-sm">{logs.total}</span>}
            </div>
          </div>
        </div>
        <div className="card-body">
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="flex items-start gap-4 p-3 border-b border-base-200">
                  <div className="skeleton h-8 w-8 rounded" />
                  <div className="flex-1">
                    <div className="skeleton h-4 w-64 mb-2" />
                    <div className="skeleton h-3 w-32" />
                  </div>
                </div>
              ))}
            </div>
          ) : logs?.items.length === 0 ? (
            <div className="text-center py-12 text-base-content/60">
              <FileText className="h-12 w-12 mx-auto mb-4 text-base-content/50" />
              <p>No audit logs found</p>
            </div>
          ) : (
            <div className="divide-y divide-base-200">
              {logs?.items.map((log) => (
                <div key={log.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2 rounded-lg bg-base-200 ${getActionColor(log.action)}`}
                    >
                      {getActionIcon(log.action)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">
                          {log.actor?.displayName || 'Unknown'}
                        </span>
                        <span className="text-base-content/60">
                          {formatActionLabel(log.action)}
                        </span>
                        {log.targetType && (
                          <>
                            <span className="text-base-content/40">on</span>
                            <span className="badge badge-ghost badge-sm">
                              {log.targetType}
                              {log.targetId && `: ${log.targetId.substring(0, 8)}...`}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-base-content/50">
                        <span title={format(new Date(log.createdAt), 'PPpp')}>
                          {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                        </span>
                        {log.actor?.maskedEmail && (
                          <span className="font-mono">{log.actor.maskedEmail}</span>
                        )}
                        {log.ipAddress && <span>{log.ipAddress}</span>}
                      </div>

                      {log.affectedUser && (
                        <div className="mt-1 text-xs">
                          <span className="text-base-content/50">Affected: </span>
                          <span>{log.affectedUser.displayName}</span>
                          <span className="font-mono text-base-content/50 ml-1">
                            ({log.affectedUser.maskedEmail})
                          </span>
                        </div>
                      )}

                      {log.metadata && Object.keys(log.metadata).length > 0 && (
                        <details className="mt-2">
                          <summary className="text-xs text-base-content/50 cursor-pointer hover:text-base-content/70">
                            Details
                          </summary>
                          <pre className="mt-1 text-xs bg-base-200 p-2 rounded overflow-x-auto">
                            {JSON.stringify(log.metadata, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {logs && logs.total > pageSize && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-base-300">
              <p className="text-sm text-base-content/60">
                Showing {page * pageSize + 1} to {Math.min((page + 1) * pageSize, logs.total)} of{' '}
                {logs.total}
              </p>
              <div className="flex gap-2">
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 0}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={!logs.nextCursor}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Info card */}
      <div className="alert alert-info">
        <AlertCircle className="h-5 w-5" />
        <div>
          <p className="font-medium">Immutable Audit Trail</p>
          <p className="text-sm">
            All admin actions are permanently logged and cannot be modified or deleted.
            Logs include the actor, action, target, timestamp, and IP address.
          </p>
        </div>
      </div>
    </div>
  );
}
