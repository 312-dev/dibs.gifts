'use client';

import { useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { format, formatDistanceToNow } from 'date-fns';
import {
  Calendar,
  Search,
  Shield,
  Users2,
  ListChecks,
  ChevronLeft,
  ChevronRight,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react';

export default function AdminEventsPage() {
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'startDate' | 'name'>('startDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>();
  const [upcomingFilter, setUpcomingFilter] = useState<boolean | undefined>();
  const [page, setPage] = useState(0);

  const pageSize = 20;

  const { data: events, isLoading } = trpc.admin.listEvents.useQuery({
    cursor: page * pageSize,
    limit: pageSize,
    search: search || undefined,
    sortBy,
    sortOrder,
    filter: {
      active: activeFilter,
      upcoming: upcomingFilter,
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(0);
  };

  const isUpcoming = (date: Date) => new Date(date) >= new Date();
  const isPast = (date: Date) => new Date(date) < new Date();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Events</h2>
        <p className="text-base-content/60 mt-1">
          View event information (personal data is masked)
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
                  placeholder="Search by event name..."
                  className="grow"
                />
                <button type="submit" className="btn btn-primary btn-sm">Search</button>
              </label>
            </form>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                className="select select-bordered"
                value={activeFilter === undefined ? '' : activeFilter.toString()}
                onChange={(e) => {
                  setActiveFilter(e.target.value === '' ? undefined : e.target.value === 'true');
                  setPage(0);
                }}
              >
                <option value="">All Status</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </select>

              <select
                className="select select-bordered"
                value={upcomingFilter === undefined ? '' : upcomingFilter.toString()}
                onChange={(e) => {
                  setUpcomingFilter(e.target.value === '' ? undefined : e.target.value === 'true');
                  setPage(0);
                }}
              >
                <option value="">All Dates</option>
                <option value="true">Upcoming Only</option>
              </select>

              <select
                className="select select-bordered"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as 'createdAt' | 'startDate' | 'name');
                  setPage(0);
                }}
              >
                <option value="startDate">Sort by Date</option>
                <option value="name">Sort by Name</option>
                <option value="createdAt">Sort by Created</option>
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

      {/* Events list */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body pb-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Events</h3>
              {events && (
                <span className="badge badge-ghost badge-sm">{events.total}</span>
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
                    <th>Event</th>
                    <th>Group</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Participants</th>
                    <th>Wishlists</th>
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
                      <td><div className="skeleton h-4 w-20" /></td>
                      <td><div className="skeleton h-5 w-16" /></td>
                      <td><div className="skeleton h-5 w-12" /></td>
                      <td><div className="skeleton h-5 w-12" /></td>
                      <td><div className="skeleton h-8 w-16" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : events?.items.length === 0 ? (
            <div className="text-center py-12 text-base-content/60">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-base-content/50" />
              <p>No events found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-zebra table-pin-rows">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Group</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Participants</th>
                    <th>Wishlists</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {events?.items.map((event) => (
                    <tr key={event.id} className="hover:bg-base-200/50">
                      {/* Event info */}
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="avatar placeholder">
                            <div className="bg-primary/10 text-primary rounded-full w-10 h-10 flex items-center justify-center">
                              {event.icon ? (
                                <span className="text-lg">{event.icon}</span>
                              ) : (
                                <Calendar className="h-5 w-5" />
                              )}
                            </div>
                          </div>
                          <div>
                            <div className="font-medium">{event.name}</div>
                            {event.createdBy && (
                              <div className="text-xs text-base-content/60">
                                by {event.createdBy.displayName}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Group */}
                      <td>
                        <Link
                          href={`/admin/groups/${event.group.id}`}
                          className="text-sm text-primary hover:underline"
                        >
                          {event.group.name}
                        </Link>
                      </td>

                      {/* Date */}
                      <td>
                        <div className="flex items-center gap-1">
                          {isUpcoming(event.startDate) ? (
                            <Clock className="h-3.5 w-3.5 text-info" />
                          ) : (
                            <CheckCircle className="h-3.5 w-3.5 text-base-content/50" />
                          )}
                          <span className="text-sm whitespace-nowrap">
                            {format(new Date(event.startDate), 'MMM d, yyyy')}
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {event.deletedAt ? (
                            <span className="badge badge-error badge-sm">Deleted</span>
                          ) : event.isActive ? (
                            <span className="badge badge-success badge-sm">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Active
                            </span>
                          ) : (
                            <span className="badge badge-warning badge-sm">
                              <XCircle className="h-3 w-3 mr-1" />
                              Inactive
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Participants */}
                      <td>
                        <div className="flex items-center gap-1">
                          <Users2 className="h-3.5 w-3.5 text-base-content/50" />
                          <span className="font-medium">{event.participantCount}</span>
                        </div>
                      </td>

                      {/* Wishlists */}
                      <td>
                        <div className="flex items-center gap-1">
                          <ListChecks className="h-3.5 w-3.5 text-base-content/50" />
                          <span className="font-medium">{event.wishlistCount}</span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td>
                        <Link href={`/admin/events/${event.id}`}>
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
          {events && events.total > pageSize && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-base-300">
              <p className="text-sm text-base-content/60">
                Showing {page * pageSize + 1} to {Math.min((page + 1) * pageSize, events.total)} of{' '}
                {events.total}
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
                  disabled={!events.nextCursor}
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
            User emails are masked. Event details are visible but sensitive user data is protected.
          </p>
        </div>
      </div>
    </div>
  );
}
