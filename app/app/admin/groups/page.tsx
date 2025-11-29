'use client';

import { useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow } from 'date-fns';
import {
  Users2,
  Search,
  Shield,
  Calendar,
  ListChecks,
  ChevronLeft,
  ChevronRight,
  Eye,
  MapPin,
} from 'lucide-react';

export default function AdminGroupsPage() {
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'name' | 'memberCount'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);

  const pageSize = 20;

  const { data: groups, isLoading } = trpc.admin.listGroups.useQuery({
    cursor: page * pageSize,
    limit: pageSize,
    search: search || undefined,
    sortBy,
    sortOrder,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(0);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Groups</h2>
        <p className="text-base-content/60 mt-1">
          View group information (personal data is masked)
        </p>
      </div>

      {/* Search and filters */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body p-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            {/* Search */}
            <form onSubmit={handleSearch} className="flex-1">
              <label className="input input-bordered flex items-center gap-2">
                <Search className="h-4 w-4 text-base-content/50" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by group name..."
                  className="grow"
                />
                <button type="submit" className="btn btn-primary btn-sm">Search</button>
              </label>
            </form>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                className="select select-bordered"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as 'createdAt' | 'name' | 'memberCount');
                  setPage(0);
                }}
              >
                <option value="createdAt">Sort by Date</option>
                <option value="name">Sort by Name</option>
                <option value="memberCount">Sort by Members</option>
              </select>

              <select
                className="select select-bordered"
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value as 'asc' | 'desc');
                  setPage(0);
                }}
              >
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Groups list */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body pb-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users2 className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Groups</h3>
              {groups && (
                <span className="badge badge-ghost badge-sm">{groups.total}</span>
              )}
            </div>
          </div>
        </div>
        <div className="card-body pt-4">
          {isLoading ? (
            <div className="overflow-x-auto">
              <table className="table table-zebra">
                <thead>
                  <tr>
                    <th>Group</th>
                    <th>Owner</th>
                    <th>Members</th>
                    <th>Events</th>
                    <th>Wishlists</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {[...Array(5)].map((_, i) => (
                    <tr key={i}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="skeleton h-10 w-10 rounded-full shrink-0" />
                          <div className="space-y-2">
                            <div className="skeleton h-4 w-28" />
                            <div className="skeleton h-3 w-36" />
                          </div>
                        </div>
                      </td>
                      <td><div className="skeleton h-4 w-24" /></td>
                      <td><div className="skeleton h-5 w-12" /></td>
                      <td><div className="skeleton h-5 w-12" /></td>
                      <td><div className="skeleton h-5 w-12" /></td>
                      <td><div className="skeleton h-4 w-20" /></td>
                      <td><div className="skeleton h-8 w-16" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : groups?.items.length === 0 ? (
            <div className="text-center py-12 text-base-content/60">
              <Users2 className="h-12 w-12 mx-auto mb-4 text-base-content/50" />
              <p>No groups found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-zebra table-pin-rows">
                <thead>
                  <tr>
                    <th>Group</th>
                    <th>Owner</th>
                    <th>Members</th>
                    <th>Events</th>
                    <th>Wishlists</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {groups?.items.map((group) => (
                    <tr key={group.id} className="hover:bg-base-200/50">
                      {/* Group info */}
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="avatar placeholder">
                            <div className="bg-primary/10 text-primary rounded-full w-10 h-10">
                              {group.avatarUrl ? (
                                <img src={group.avatarUrl} alt={group.name} className="rounded-full" />
                              ) : (
                                <span className="text-sm">{group.name[0]}</span>
                              )}
                            </div>
                          </div>
                          <div>
                            <div className="font-medium">{group.name}</div>
                            <div className="flex items-center gap-1 text-xs text-base-content/60">
                              {group.hasShippingAddress && (
                                <span className="badge badge-ghost badge-xs" title="Has shipping address">
                                  <MapPin className="h-2.5 w-2.5 mr-0.5" />
                                  ADDR
                                </span>
                              )}
                              {group.settings.enableBirthdays && (
                                <span className="badge badge-ghost badge-xs" title="Birthdays enabled">
                                  BD
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Owner */}
                      <td>
                        <div className="text-sm">
                          <div className="font-medium">{group.superAdmin.displayName}</div>
                          <div className="text-xs text-base-content/60 font-mono">
                            {group.superAdmin.maskedEmail}
                          </div>
                        </div>
                      </td>

                      {/* Members */}
                      <td>
                        <div className="flex items-center gap-1">
                          <Users2 className="h-3.5 w-3.5 text-base-content/50" />
                          <span className="font-medium">{group.memberCount}</span>
                        </div>
                      </td>

                      {/* Events */}
                      <td>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-base-content/50" />
                          <span className="font-medium">{group.eventCount}</span>
                        </div>
                      </td>

                      {/* Wishlists */}
                      <td>
                        <div className="flex items-center gap-1">
                          <ListChecks className="h-3.5 w-3.5 text-base-content/50" />
                          <span className="font-medium">{group.wishlistCount}</span>
                        </div>
                      </td>

                      {/* Created date */}
                      <td>
                        <span className="text-sm text-base-content/70 whitespace-nowrap">
                          {formatDistanceToNow(new Date(group.createdAt), { addSuffix: true })}
                        </span>
                      </td>

                      {/* Actions */}
                      <td>
                        <Link href={`/admin/groups/${group.id}`}>
                          <button className="btn btn-ghost btn-xs">
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {groups && groups.total > pageSize && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-base-300">
              <p className="text-sm text-base-content/60">
                Showing {page * pageSize + 1} to {Math.min((page + 1) * pageSize, groups.total)} of{' '}
                {groups.total}
              </p>
              <div className="join">
                <button
                  className="join-item btn btn-sm"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 0}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  className="join-item btn btn-sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={!groups.nextCursor}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Privacy notice */}
      <div className="alert alert-info">
        <Shield className="h-5 w-5" />
        <div>
          <p className="font-medium">Privacy Protection</p>
          <p className="text-sm">
            User emails are masked. Shipping addresses are not visible.
            To assist with a group, use a support code provided by a group admin.
          </p>
        </div>
      </div>
    </div>
  );
}
