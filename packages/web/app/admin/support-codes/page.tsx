'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow } from 'date-fns';
import {
  TicketCheck,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Copy,
  Eye,
  X,
  Zap,
} from 'lucide-react';
import { notifications } from '@/shared/lib/toast';

type CodeStatus = 'all' | 'active' | 'used' | 'expired' | 'revoked';

const statusConfig: Record<CodeStatus, { label: string; badge: string; icon: React.ReactNode }> = {
  all: { label: 'All', badge: 'badge-ghost', icon: null },
  active: { label: 'Active', badge: 'badge-success', icon: <CheckCircle className="h-3 w-3" /> },
  used: { label: 'Used', badge: 'badge-info', icon: <Eye className="h-3 w-3" /> },
  expired: { label: 'Expired', badge: 'badge-warning', icon: <Clock className="h-3 w-3" /> },
  revoked: { label: 'Revoked', badge: 'badge-error', icon: <XCircle className="h-3 w-3" /> },
};

export default function AdminSupportCodesPage() {
  const [statusFilter, setStatusFilter] = useState<CodeStatus>('all');
  const [redeemCode, setRedeemCode] = useState('');
  const [showRedeemModal, setShowRedeemModal] = useState(false);

  const utils = trpc.useUtils();

  const { data: codes, isLoading } = trpc.admin.listSupportCodes.useQuery({
    status: statusFilter,
    limit: 50,
  });

  const redeemMutation = trpc.admin.redeemSupportCode.useMutation({
    onSuccess: (data) => {
      notifications.success(
        'Support code redeemed',
        `You now have access to ${data.group.name}`
      );
      setShowRedeemModal(false);
      setRedeemCode('');
      utils.admin.listSupportCodes.invalidate();
    },
    onError: (error) => {
      notifications.error('Failed to redeem code', error.message);
    },
  });

  const revokeMutation = trpc.admin.revokeSupportCode.useMutation({
    onSuccess: () => {
      notifications.success('Support code revoked');
      utils.admin.listSupportCodes.invalidate();
    },
    onError: (error) => {
      notifications.error('Failed to revoke code', error.message);
    },
  });

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    notifications.success('Code copied to clipboard');
  };

  const closeRedeemModal = () => {
    setShowRedeemModal(false);
    setRedeemCode('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Support Codes</h2>
          <p className="text-base-content/60 mt-1">
            Redeem codes from group admins to access group data
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowRedeemModal(true)}>
          <TicketCheck className="h-4 w-4 mr-2" />
          Redeem Code
        </button>
      </div>

      {/* Filters */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body p-4">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(statusConfig) as CodeStatus[]).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`btn btn-sm ${
                  statusFilter === status ? 'btn-primary' : 'btn-ghost'
                }`}
              >
                {statusConfig[status].icon}
                {statusConfig[status].label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Codes list */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body pb-0">
          <div className="flex items-center gap-2">
            <TicketCheck className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">
              {statusFilter === 'all' ? 'All Codes' : `${statusConfig[statusFilter].label} Codes`}
            </h3>
            {codes && (
              <span className="badge badge-ghost badge-sm">{codes.total}</span>
            )}
          </div>
        </div>
        <div className="card-body">
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4 border border-base-300 rounded-lg">
                  <div className="skeleton h-10 w-32" />
                  <div className="flex-1">
                    <div className="skeleton h-4 w-48 mb-2" />
                    <div className="skeleton h-3 w-32" />
                  </div>
                  <div className="skeleton h-8 w-20" />
                </div>
              ))}
            </div>
          ) : codes?.items.length === 0 ? (
            <div className="text-center py-12 text-base-content/60">
              <TicketCheck className="h-12 w-12 mx-auto mb-4 text-base-content/50" />
              <p>No support codes found</p>
              <p className="text-sm mt-1">
                {statusFilter === 'all'
                  ? 'Redeem a code to access group data'
                  : `No ${statusFilter} codes`}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {codes?.items.map((code) => (
                <div
                  key={code.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 border border-base-300 rounded-lg hover:border-base-200 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <code className="font-mono text-sm bg-base-200 px-3 py-1.5 rounded">
                      {code.code}
                    </code>
                    <button
                      onClick={() => handleCopyCode(code.code)}
                      className="btn btn-ghost btn-xs btn-square"
                      title="Copy code"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{code.group.name}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-base-content/60 mt-1">
                      <span>Created by {code.createdBy.displayName}</span>
                      <span>&#8226;</span>
                      <span>{formatDistanceToNow(new Date(code.createdAt), { addSuffix: true })}</span>
                      {code.usedBy && (
                        <>
                          <span>&#8226;</span>
                          <span>Used by {code.usedBy.displayName}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {code.sessionActive ? (
                      <span className="badge badge-sm badge-success gap-1">
                        <Zap className="h-3 w-3" />
                        Session Active
                      </span>
                    ) : (
                      <span
                        className={`badge badge-sm ${statusConfig[code.status as CodeStatus]?.badge || 'badge-ghost'}`}
                      >
                        {statusConfig[code.status as CodeStatus]?.icon}
                        {code.status}
                      </span>
                    )}

                    {code.status === 'active' && (
                      <button
                        className="btn btn-ghost btn-sm text-error hover:text-error"
                        onClick={() => revokeMutation.mutate({ codeId: code.id })}
                        disabled={revokeMutation.isPending}
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Permissions info */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body pb-0">
          <h3 className="font-semibold">About Support Codes</h3>
        </div>
        <div className="card-body prose prose-sm max-w-none">
          <p className="text-base-content/70">
            Support codes are generated by group owners to temporarily grant you access to their group data.
            When you redeem a code, you can:
          </p>
          <ul className="text-base-content/70">
            <li><strong>VIEW_MEMBERS</strong>: See group member list with masked personal info</li>
            <li><strong>VIEW_WISHLISTS</strong>: Access wishlists within the group</li>
            <li><strong>MODERATE_CONTENT</strong>: Remove inappropriate items or comments</li>
            <li><strong>MANAGE_INVITES</strong>: View and revoke pending invites</li>
            <li><strong>EDIT_ITEMS</strong>: Delete items from wishlists (with audit logging)</li>
          </ul>
          <p className="text-base-content/70">
            Access expires when the code expires or is revoked by the group owner.
          </p>
        </div>
      </div>

      {/* Redeem Modal */}
      {showRedeemModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Redeem Support Code</h3>
              <button onClick={closeRedeemModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (redeemCode.trim()) {
                  redeemMutation.mutate({ code: redeemCode.trim() });
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="label">
                  <span className="label-text">Enter code from group owner</span>
                </label>
                <input
                  type="text"
                  value={redeemCode}
                  onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
                  placeholder="SUP-XXXXXX-XXX"
                  className="input input-bordered w-full font-mono"
                  autoFocus
                />
                <label className="label">
                  <span className="label-text-alt text-base-content/50">
                    Code format: SUP-XXXXXX-XXX
                  </span>
                </label>
              </div>

              <div className="alert alert-info">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">
                  Redeeming a code grants you temporary access to the group. All actions are logged.
                </span>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={closeRedeemModal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!redeemCode.trim() || redeemMutation.isPending}
                >
                  {redeemMutation.isPending ? 'Redeeming...' : 'Redeem'}
                </button>
              </div>
            </form>
          </div>
          <div className="modal-backdrop" onClick={closeRedeemModal}>
            <button>close</button>
          </div>
        </div>
      )}
    </div>
  );
}
