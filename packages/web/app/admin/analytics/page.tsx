'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { format } from 'date-fns';
import {
  Activity,
  Users,
  UsersRound,
  ListTodo,
  Gift,
  Heart,
  Calendar,
} from 'lucide-react';

type Period = '7d' | '30d' | '90d' | '1y';

const periodLabels: Record<Period, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  '1y': 'Last year',
};

const colorClasses = {
  primary: 'bg-primary/10 text-primary',
  secondary: 'bg-secondary/10 text-secondary',
  accent: 'bg-accent/10 text-accent',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  error: 'bg-error/10 text-error',
  info: 'bg-info/10 text-info',
};

function StatCard({
  title,
  value,
  icon,
  color = 'primary',
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'error' | 'info';
}) {
  return (
    <div className="card bg-base-100 shadow-sm">
      <div className="card-body p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-base-content/60">{title}</p>
            <p className="text-2xl font-bold mt-1">{value.toLocaleString()}</p>
          </div>
          <div className={`p-3 rounded-lg ${colorClasses[color]}`}>{icon}</div>
        </div>
      </div>
    </div>
  );
}

function SimpleChart({
  data,
  dataKey,
  label,
  color = '#3b82f6',
}: {
  data: Array<{ date: string; [key: string]: number | string }>;
  dataKey: string;
  label: string;
  color?: string;
}) {
  if (!data.length) return null;

  const values = data.map((d) => d[dataKey] as number);
  const max = Math.max(...values, 1);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-sm text-base-content/60">
          Total: {values.reduce((a, b) => a + b, 0).toLocaleString()}
        </span>
      </div>
      <div className="flex items-end gap-[2px] h-24">
        {data.map((point, i) => {
          const value = point[dataKey] as number;
          const height = max > 0 ? (value / max) * 100 : 0;
          return (
            <div
              key={i}
              className="flex-1 group relative cursor-pointer"
              title={`${format(new Date(point.date), 'MMM d')}: ${value}`}
            >
              <div
                className="w-full rounded-t transition-all group-hover:opacity-80"
                style={{
                  height: `${Math.max(height, 2)}%`,
                  backgroundColor: color,
                }}
              />
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-base-300 px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10">
                {format(new Date(point.date), 'MMM d')}: {value}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [period, setPeriod] = useState<Period>('30d');

  const { data: analytics, isLoading } = trpc.admin.getAnalytics.useQuery({ period });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Analytics</h2>
          <p className="text-base-content/60 mt-1">
            Aggregate platform metrics (no personal data)
          </p>
        </div>

        {/* Period selector */}
        <div className="flex gap-1 bg-base-200 p-1 rounded-lg">
          {(Object.keys(periodLabels) as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                period === p
                  ? 'bg-primary text-primary-content'
                  : 'hover:bg-base-300 text-base-content/70'
              }`}
            >
              {periodLabels[p]}
            </button>
          ))}
        </div>
      </div>

      {/* Privacy notice */}
      <div className="alert alert-info">
        <Activity className="h-5 w-5" />
        <div>
          <p className="font-medium">GDPR-Compliant Analytics</p>
          <p className="text-sm">
            All data shown is aggregate only. No personal information is exposed or tracked.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          {/* Loading state for totals */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="card bg-base-100 shadow-sm">
                <div className="card-body p-4">
                  <div className="skeleton h-4 w-20 mb-2" />
                  <div className="skeleton h-8 w-16" />
                </div>
              </div>
            ))}
          </div>
          {/* Loading state for charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card bg-base-100 shadow-sm">
                <div className="card-body pb-0">
                  <div className="skeleton h-5 w-32" />
                </div>
                <div className="card-body">
                  <div className="skeleton h-24 w-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : analytics ? (
        <>
          {/* Summary totals */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <StatCard
              title="New Signups"
              value={analytics.totals.signups}
              icon={<Users className="h-5 w-5" />}
              color="primary"
            />
            <StatCard
              title="Groups Created"
              value={analytics.totals.groups}
              icon={<UsersRound className="h-5 w-5" />}
              color="secondary"
            />
            <StatCard
              title="Wishlists Created"
              value={analytics.totals.wishlists}
              icon={<ListTodo className="h-5 w-5" />}
              color="accent"
            />
            <StatCard
              title="Items Added"
              value={analytics.totals.items}
              icon={<Gift className="h-5 w-5" />}
              color="success"
            />
            <StatCard
              title="Dibs Claimed"
              value={analytics.totals.dibs}
              icon={<Heart className="h-5 w-5" />}
              color="error"
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card bg-base-100 shadow-sm">
              <div className="card-body pb-0">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold">User Signups</h3>
                </div>
              </div>
              <div className="card-body">
                <SimpleChart
                  data={analytics.timeline}
                  dataKey="signups"
                  label="Daily signups"
                  color="#3b82f6"
                />
              </div>
            </div>

            <div className="card bg-base-100 shadow-sm">
              <div className="card-body pb-0">
                <div className="flex items-center gap-2">
                  <UsersRound className="h-5 w-5 text-secondary" />
                  <h3 className="font-semibold">Groups Created</h3>
                </div>
              </div>
              <div className="card-body">
                <SimpleChart
                  data={analytics.timeline}
                  dataKey="groups"
                  label="Daily groups"
                  color="#8b5cf6"
                />
              </div>
            </div>

            <div className="card bg-base-100 shadow-sm">
              <div className="card-body pb-0">
                <div className="flex items-center gap-2">
                  <Gift className="h-5 w-5 text-success" />
                  <h3 className="font-semibold">Items Added</h3>
                </div>
              </div>
              <div className="card-body">
                <SimpleChart
                  data={analytics.timeline}
                  dataKey="items"
                  label="Daily items"
                  color="#22c55e"
                />
              </div>
            </div>

            <div className="card bg-base-100 shadow-sm">
              <div className="card-body pb-0">
                <div className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-error" />
                  <h3 className="font-semibold">Dibs Claimed</h3>
                </div>
              </div>
              <div className="card-body">
                <SimpleChart
                  data={analytics.timeline}
                  dataKey="dibs"
                  label="Daily dibs"
                  color="#ef4444"
                />
              </div>
            </div>
          </div>

          {/* Date range info */}
          <div className="text-center text-sm text-base-content/50">
            <Calendar className="h-4 w-4 inline mr-1" />
            Data from {format(new Date(analytics.startDate), 'MMM d, yyyy')} to{' '}
            {format(new Date(analytics.endDate), 'MMM d, yyyy')}
          </div>
        </>
      ) : (
        <div className="text-center py-12 text-base-content/60">
          <Activity className="h-12 w-12 mx-auto mb-4 text-base-content/50" />
          <p>No analytics data available</p>
        </div>
      )}
    </div>
  );
}
