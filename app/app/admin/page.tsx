'use client';

import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import {
  Users,
  Gift,
  ListTodo,
  UsersRound,
  Calendar,
  TrendingUp,
  Activity,
  AlertCircle,
  Heart,
  ShoppingCart,
  DollarSign,
  BarChart3,
  CheckCircle,
  XCircle,
  UserPlus,
  Gauge,
  Sparkles,
  MessageSquare,
  TrendingDown,
} from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  description?: string;
  trend?: {
    value: number;
    label: string;
  };
  loading?: boolean;
  color?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'error' | 'info';
}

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
  description,
  trend,
  loading,
  color = 'primary',
}: StatCardProps) {
  if (loading) {
    return (
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body p-5">
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div className="skeleton h-4 w-24" />
              <div className="skeleton h-8 w-16" />
              <div className="skeleton h-3 w-32" />
            </div>
            <div className="skeleton h-12 w-12 rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card bg-base-100 shadow-sm">
      <div className="card-body p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-base-content/60">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {description && (
              <p className="text-xs text-base-content/50 mt-1">{description}</p>
            )}
            {trend && (
              <div className="flex items-center gap-1 mt-2">
                {trend.value >= 0 ? (
                  <TrendingUp className="h-3 w-3 text-success" />
                ) : (
                  <TrendingDown className="h-3 w-3 text-error" />
                )}
                <span
                  className={`text-xs font-medium ${
                    trend.value >= 0 ? 'text-success' : 'text-error'
                  }`}
                >
                  {trend.value >= 0 ? '+' : ''}
                  {trend.value}%
                </span>
                <span className="text-xs text-base-content/50">{trend.label}</span>
              </div>
            )}
          </div>
          <div className={`p-3 rounded-lg ${colorClasses[color]}`}>{icon}</div>
        </div>
      </div>
    </div>
  );
}

function HealthScoreGauge({
  score,
  status,
  loading,
}: {
  score: number;
  status: 'healthy' | 'warning' | 'critical';
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-4">
        <div className="skeleton h-24 w-24 rounded-full" />
        <div className="skeleton h-4 w-16 mt-2" />
      </div>
    );
  }

  const statusColor =
    status === 'healthy' ? 'text-success' : status === 'warning' ? 'text-warning' : 'text-error';
  const bgColor =
    status === 'healthy'
      ? 'bg-success/10'
      : status === 'warning'
        ? 'bg-warning/10'
        : 'bg-error/10';

  return (
    <div className="flex flex-col items-center justify-center py-4">
      <div
        className={`radial-progress ${statusColor} ${bgColor}`}
        style={{ '--value': score, '--size': '6rem', '--thickness': '0.5rem' } as React.CSSProperties}
        role="progressbar"
      >
        <span className="text-2xl font-bold">{score}</span>
      </div>
      <span className={`text-sm font-medium mt-2 capitalize ${statusColor}`}>{status}</span>
    </div>
  );
}

function ProgressBar({
  value,
  max = 100,
  color = 'primary',
  label,
  showValue = true,
}: {
  value: number;
  max?: number;
  color?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'error' | 'info';
  label?: string;
  showValue?: boolean;
}) {
  const percentage = Math.round((value / max) * 100);
  return (
    <div className="space-y-1">
      {(label || showValue) && (
        <div className="flex justify-between text-xs text-base-content/60">
          {label && <span>{label}</span>}
          {showValue && <span>{percentage}%</span>}
        </div>
      )}
      <progress
        className={`progress progress-${color} w-full h-2`}
        value={value}
        max={max}
      />
    </div>
  );
}

export default function AdminDashboardPage() {
  const { data: stats, isLoading: statsLoading } = trpc.admin.getStats.useQuery();
  const { data: engagement, isLoading: engagementLoading } =
    trpc.admin.getEngagementMetrics.useQuery();
  const { data: health, isLoading: healthLoading } = trpc.admin.getHealthIndicators.useQuery();
  const { data: priceData, isLoading: priceLoading } = trpc.admin.getPriceDistribution.useQuery();
  const { data: recentSignups, isLoading: signupsLoading } = trpc.admin.getRecentSignups.useQuery({
    limit: 8,
  });
  const { data: topGroups, isLoading: groupsLoading } = trpc.admin.getTopGroups.useQuery({
    limit: 5,
  });
  const { data: featureUsage, isLoading: featureLoading } = trpc.admin.getFeatureUsage.useQuery();

  const isLoading = statsLoading;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Dashboard Overview</h2>
        <p className="text-base-content/60 mt-1">
          Aggregate statistics and system health
        </p>
      </div>

      {/* Privacy notice */}
      <div className="alert alert-info">
        <AlertCircle className="h-5 w-5" />
        <div>
          <p className="font-medium">Privacy-First Admin</p>
          <p className="text-sm">
            User data is protected. Personal details like emails and addresses are masked. Use
            support codes to access specific group data when authorized by group admins.
          </p>
        </div>
      </div>

      {/* Primary Stats grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Users"
          value={stats?.totalUsers.toLocaleString() ?? '-'}
          icon={<Users className="h-6 w-6" />}
          description="Registered accounts"
          trend={stats?.usersTrend}
          loading={isLoading}
          color="primary"
        />
        <StatCard
          title="Total Groups"
          value={stats?.totalGroups.toLocaleString() ?? '-'}
          icon={<UsersRound className="h-6 w-6" />}
          description="Active groups"
          trend={stats?.groupsTrend}
          loading={isLoading}
          color="secondary"
        />
        <StatCard
          title="Total Wishlists"
          value={stats?.totalWishlists.toLocaleString() ?? '-'}
          icon={<ListTodo className="h-6 w-6" />}
          description="Created wishlists"
          loading={isLoading}
          color="accent"
        />
        <StatCard
          title="Total Items"
          value={stats?.totalItems.toLocaleString() ?? '-'}
          icon={<Gift className="h-6 w-6" />}
          description="Wishlist items"
          loading={isLoading}
          color="success"
        />
      </div>

      {/* Health Score + Engagement Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Platform Health */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body">
            <div className="flex items-center gap-2 mb-2">
              <Gauge className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Platform Health</h3>
            </div>
            <HealthScoreGauge
              score={health?.healthScore ?? 0}
              status={(health?.status as 'healthy' | 'warning' | 'critical') ?? 'healthy'}
              loading={healthLoading}
            />
            {!healthLoading && health && (
              <div className="space-y-2 mt-2">
                <div className="flex justify-between text-sm">
                  <span className="text-base-content/60">Daily Active</span>
                  <span className="font-medium">{health.metrics.dailyActiveRate}%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-base-content/60">Weekly Active</span>
                  <span className="font-medium">{health.metrics.weeklyActiveRate}%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-base-content/60">Failed Logins (24h)</span>
                  <span
                    className={`font-medium ${health.metrics.failedLogins24h > 50 ? 'text-error' : ''}`}
                  >
                    {health.metrics.failedLogins24h}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-base-content/60">Stale Dibs (90d+)</span>
                  <span
                    className={`font-medium ${health.metrics.staleDibs > 100 ? 'text-warning' : ''}`}
                  >
                    {health.metrics.staleDibs}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Engagement Metrics */}
        <div className="card bg-base-100 shadow-sm lg:col-span-2">
          <div className="card-body">
            <div className="flex items-center gap-2 mb-4">
              <Heart className="h-5 w-5 text-error" />
              <h3 className="font-semibold">Engagement Metrics</h3>
            </div>
            {engagementLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="text-center">
                    <div className="skeleton h-12 w-12 rounded-full mx-auto" />
                    <div className="skeleton h-4 w-16 mx-auto mt-2" />
                  </div>
                ))}
              </div>
            ) : engagement ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div
                    className="radial-progress text-success bg-success/10"
                    style={
                      {
                        '--value': engagement.purchaseRate,
                        '--size': '3.5rem',
                        '--thickness': '0.4rem',
                      } as React.CSSProperties
                    }
                    role="progressbar"
                  >
                    <span className="text-sm font-bold">{engagement.purchaseRate}%</span>
                  </div>
                  <p className="text-xs text-base-content/60 mt-2">Purchase Rate</p>
                  <p className="text-xs text-base-content/40">
                    ({engagement.totals.purchasedDibs}/{engagement.totals.totalDibs})
                  </p>
                </div>
                <div className="text-center">
                  <div
                    className="radial-progress text-info bg-info/10"
                    style={
                      {
                        '--value': engagement.purchaseRateThisMonth,
                        '--size': '3.5rem',
                        '--thickness': '0.4rem',
                      } as React.CSSProperties
                    }
                    role="progressbar"
                  >
                    <span className="text-sm font-bold">{engagement.purchaseRateThisMonth}%</span>
                  </div>
                  <p className="text-xs text-base-content/60 mt-2">This Month</p>
                  <p className="text-xs text-base-content/40">Purchase rate</p>
                </div>
                <div className="text-center">
                  <div
                    className="radial-progress text-secondary bg-secondary/10"
                    style={
                      {
                        '--value': engagement.groupDibCompletionRate,
                        '--size': '3.5rem',
                        '--thickness': '0.4rem',
                      } as React.CSSProperties
                    }
                    role="progressbar"
                  >
                    <span className="text-sm font-bold">{engagement.groupDibCompletionRate}%</span>
                  </div>
                  <p className="text-xs text-base-content/60 mt-2">Group Dibs</p>
                  <p className="text-xs text-base-content/40">Completion rate</p>
                </div>
                <div className="text-center">
                  <div
                    className="radial-progress text-primary bg-primary/10"
                    style={
                      {
                        '--value': engagement.onboardingCompletionRate,
                        '--size': '3.5rem',
                        '--thickness': '0.4rem',
                      } as React.CSSProperties
                    }
                    role="progressbar"
                  >
                    <span className="text-sm font-bold">{engagement.onboardingCompletionRate}%</span>
                  </div>
                  <p className="text-xs text-base-content/60 mt-2">Onboarding</p>
                  <p className="text-xs text-base-content/40">Completion rate</p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Activity stats + System Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent activity */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Recent Activity (24h)</h3>
            </div>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="skeleton h-8 w-8 rounded-full" />
                    <div className="flex-1">
                      <div className="skeleton h-4 w-3/4" />
                      <div className="skeleton h-3 w-1/2 mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-base-200">
                  <div className="flex items-center gap-2">
                    <UserPlus className="h-4 w-4 text-primary" />
                    <span className="text-sm">New users</span>
                  </div>
                  <span className="font-semibold">{stats?.newUsersToday ?? 0}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-base-200">
                  <div className="flex items-center gap-2">
                    <UsersRound className="h-4 w-4 text-secondary" />
                    <span className="text-sm">New groups</span>
                  </div>
                  <span className="font-semibold">{stats?.newGroupsToday ?? 0}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-base-200">
                  <div className="flex items-center gap-2">
                    <Gift className="h-4 w-4 text-success" />
                    <span className="text-sm">Items added</span>
                  </div>
                  <span className="font-semibold">{stats?.newItemsToday ?? 0}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-base-200">
                  <div className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-error" />
                    <span className="text-sm">Dibs claimed</span>
                  </div>
                  <span className="font-semibold">{stats?.newDibsToday ?? 0}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-base-200">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-info" />
                    <span className="text-sm">Comments</span>
                  </div>
                  <span className="font-semibold">{health?.metrics.newCommentsToday ?? 0}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="h-4 w-4 text-accent" />
                    <span className="text-sm">Purchases</span>
                  </div>
                  <span className="font-semibold">{health?.metrics.purchasesToday ?? 0}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* System Status */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">System Status</h3>
            </div>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="skeleton h-10 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-base-200">
                  <span className="text-sm">Pending deletions</span>
                  <span className="badge badge-warning badge-sm">
                    {stats?.pendingDeletions ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-base-200">
                  <span className="text-sm">Suspended users</span>
                  <span className="badge badge-error badge-sm">{stats?.suspendedUsers ?? 0}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-base-200">
                  <span className="text-sm">Active support codes</span>
                  <span className="badge badge-info badge-sm">
                    {stats?.activeSupportCodes ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-base-200">
                  <span className="text-sm">Upcoming events (7d)</span>
                  <span className="font-semibold">{stats?.upcomingEvents ?? 0}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-base-200">
                  <span className="text-sm">Active users (7d)</span>
                  <span className="font-semibold">{stats?.activeUsersWeek ?? 0}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm">Database status</span>
                  <span className="badge badge-success badge-sm">Healthy</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Price Distribution + Top Groups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Price Distribution */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body">
            <div className="flex items-center gap-2 mb-4">
              <DollarSign className="h-5 w-5 text-success" />
              <h3 className="font-semibold">Price Distribution</h3>
            </div>
            {priceLoading ? (
              <div className="space-y-3">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="skeleton h-6 w-full" />
                ))}
              </div>
            ) : priceData ? (
              <>
                <div className="space-y-2">
                  {priceData.distribution.map((range, i) => {
                    const maxCount = Math.max(...priceData.distribution.map((d) => d.count), 1);
                    return (
                      <div key={range.label} className="flex items-center gap-3">
                        <span className="text-xs w-16 text-base-content/60">{range.label}</span>
                        <div className="flex-1">
                          <div className="h-4 bg-base-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-success rounded-full transition-all"
                              style={{ width: `${(range.count / maxCount) * 100}%` }}
                            />
                          </div>
                        </div>
                        <span className="text-xs font-medium w-12 text-right">
                          {range.count.toLocaleString()}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="divider my-3" />
                <div className="grid grid-cols-3 gap-4 text-center text-sm">
                  <div>
                    <p className="text-base-content/60">Avg</p>
                    <p className="font-semibold">${priceData.stats.avgPrice.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-base-content/60">Median</p>
                    <p className="font-semibold">${priceData.stats.medianPrice.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-base-content/60">No Price</p>
                    <p className="font-semibold">{priceData.stats.totalWithoutPrice}</p>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>

        {/* Top Groups */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-secondary" />
                <h3 className="font-semibold">Top Groups by Activity</h3>
              </div>
              <Link href="/admin/analytics" className="text-xs text-primary hover:underline">
                View all
              </Link>
            </div>
            {groupsLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="skeleton h-8 w-8 rounded" />
                    <div className="flex-1">
                      <div className="skeleton h-4 w-3/4" />
                      <div className="skeleton h-3 w-1/2 mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            ) : topGroups?.groups.length ? (
              <div className="space-y-3">
                {topGroups.groups.map((group, i) => (
                  <div key={group.id} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded bg-base-200 flex items-center justify-center text-xs font-medium">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{group.name}</p>
                      <p className="text-xs text-base-content/50">
                        {group.memberCount} members · {group.eventCount} events · {group.recentDibs}{' '}
                        dibs (30d)
                      </p>
                    </div>
                    <div className="text-xs text-base-content/40">{group.activityScore} pts</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-base-content/50 py-4">No groups yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Signups + Feature Adoption */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Signups */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Recent Signups</h3>
              </div>
              <Link href="/admin/users" className="text-xs text-primary hover:underline">
                View all
              </Link>
            </div>
            {signupsLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="skeleton h-8 w-8 rounded-full" />
                    <div className="flex-1">
                      <div className="skeleton h-4 w-3/4" />
                      <div className="skeleton h-3 w-1/2 mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentSignups?.users.length ? (
              <div className="space-y-2">
                {recentSignups.users.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center gap-3 py-2 border-b border-base-200 last:border-0"
                  >
                    <div className="avatar placeholder">
                      <div className="bg-primary/10 text-primary rounded-full w-8">
                        <span className="text-xs">{user.displayName.charAt(0).toUpperCase()}</span>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{user.displayName}</p>
                      <p className="text-xs text-base-content/50">{user.maskedEmail}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {user.emailVerified ? (
                        <span title="Email verified">
                          <CheckCircle className="h-4 w-4 text-success" />
                        </span>
                      ) : (
                        <span title="Email not verified">
                          <XCircle className="h-4 w-4 text-base-content/30" />
                        </span>
                      )}
                      <span className="text-xs text-base-content/40">
                        {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-base-content/50 py-4">No recent signups</p>
            )}
          </div>
        </div>

        {/* Feature Adoption */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="h-5 w-5 text-accent" />
              <h3 className="font-semibold">Feature Adoption</h3>
            </div>
            {featureLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="skeleton h-8 w-full" />
                ))}
              </div>
            ) : featureUsage ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-base-content/60 mb-2">User Features</p>
                  <ProgressBar
                    value={featureUsage.userFeatures.customAvatar.percentage}
                    color="primary"
                    label="Custom Avatar"
                  />
                </div>
                <ProgressBar
                  value={featureUsage.userFeatures.birthdayShared.percentage}
                  color="secondary"
                  label="Birthday Shared"
                />
                <ProgressBar
                  value={featureUsage.userFeatures.preferencesSet.percentage}
                  color="accent"
                  label="Gift Preferences"
                />
                <div className="divider my-2" />
                <div>
                  <p className="text-xs font-medium text-base-content/60 mb-2">Item Features</p>
                  <ProgressBar
                    value={featureUsage.itemFeatures.groupDibsAllowed.percentage}
                    color="success"
                    label="Group Dibs Enabled"
                  />
                </div>
                <ProgressBar
                  value={featureUsage.itemFeatures.shipDirect.percentage}
                  color="info"
                  label="Ship Direct"
                />
                <div className="divider my-2" />
                <div className="flex justify-between text-sm">
                  <span className="text-base-content/60">Events with Banners</span>
                  <span className="font-medium">
                    {featureUsage.eventStats.withBanner}/{featureUsage.eventStats.total} (
                    {featureUsage.eventStats.bannerPercentage}%)
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
