'use client';

import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { cn } from '@/lib/utils/cn';
import { SystemRole } from '@/shared/types/system-role';
import {
  LayoutDashboard,
  Users,
  Shield,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  TicketCheck,
  Activity,
  UserCog,
  Users2,
  Calendar,
  ArchiveRestore,
  Loader2,
} from 'lucide-react';
import { useTwoFa } from '../_hooks/useTwoFa';
import { TotpSetupModal } from './TotpSetupModal';
import { TotpVerifyModal } from './TotpVerifyModal';

interface AdminLayoutClientProps {
  children: ReactNode;
  user: {
    id: string;
    email: string;
    displayName: string;
    systemRole: SystemRole;
  };
}

// Role hierarchy for checking permissions
const roleHierarchy: Record<SystemRole, number> = {
  [SystemRole.USER]: 0,
  [SystemRole.SUPPORT]: 1,
  [SystemRole.ADMIN]: 2,
  [SystemRole.SUPER_ADMIN]: 3,
};

function hasMinimumRole(userRole: SystemRole, requiredRole: SystemRole): boolean {
  return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
}

const navItems = [
  {
    label: 'Dashboard',
    href: '/admin',
    icon: LayoutDashboard,
    minRole: SystemRole.SUPPORT,
  },
  {
    label: 'Support Codes',
    href: '/admin/support-codes',
    icon: TicketCheck,
    minRole: SystemRole.SUPPORT,
  },
  {
    label: 'Users',
    href: '/admin/users',
    icon: Users,
    minRole: SystemRole.SUPPORT,
  },
  {
    label: 'Groups',
    href: '/admin/groups',
    icon: Users2,
    minRole: SystemRole.SUPPORT,
  },
  {
    label: 'Events',
    href: '/admin/events',
    icon: Calendar,
    minRole: SystemRole.SUPPORT,
  },
  {
    label: 'Analytics',
    href: '/admin/analytics',
    icon: Activity,
    minRole: SystemRole.SUPPORT,
  },
  {
    label: 'Recovery Tools',
    href: '/admin/recovery',
    icon: ArchiveRestore,
    minRole: SystemRole.ADMIN,
  },
  {
    label: 'Audit Logs',
    href: '/admin/audit-logs',
    icon: FileText,
    minRole: SystemRole.ADMIN,
  },
  {
    label: 'Role Management',
    href: '/admin/roles',
    icon: UserCog,
    minRole: SystemRole.SUPER_ADMIN,
  },
  {
    label: 'Settings',
    href: '/admin/settings',
    icon: Settings,
    minRole: SystemRole.SUPER_ADMIN,
  },
];

function getRoleBadgeColor(role: SystemRole): string {
  switch (role) {
    case SystemRole.SUPER_ADMIN:
      return 'badge-error';
    case SystemRole.ADMIN:
      return 'badge-warning';
    case SystemRole.SUPPORT:
      return 'badge-info';
    default:
      return 'badge-ghost';
  }
}

function getRoleLabel(role: SystemRole): string {
  switch (role) {
    case SystemRole.SUPER_ADMIN:
      return 'Super Admin';
    case SystemRole.ADMIN:
      return 'Admin';
    case SystemRole.SUPPORT:
      return 'Support';
    default:
      return 'User';
  }
}

export function AdminLayoutClient({ children, user }: AdminLayoutClientProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // 2FA state management
  const {
    isLoading: is2FaLoading,
    isEnabled: is2FaEnabled,
    isSetupRequired,
    isVerificationRequired,
    isVerified,
    lockedUntil,
    showSetupModal,
    setShowSetupModal,
    showVerifyModal,
    setShowVerifyModal,
    onSetupComplete,
    onVerified,
    onVerifyCancelled,
  } = useTwoFa();

  const visibleNavItems = navItems.filter((item) =>
    hasMinimumRole(user.systemRole, item.minRole)
  );

  // Show loading state while checking 2FA status
  // TODO: Re-enable when 2FA is turned back on
  // if (is2FaLoading) {
  //   return (
  //     <div className="min-h-screen bg-base-200 flex items-center justify-center">
  //       <div className="flex flex-col items-center gap-4">
  //         <Loader2 className="w-8 h-8 animate-spin text-primary" />
  //         <p className="text-base-content/60">Verifying security status...</p>
  //       </div>
  //     </div>
  //   );
  // }

  // Determine if content should be blocked (2FA not set up or verification required)
  // TODO: Re-enable when 2FA is turned back on
  // const contentBlocked = isSetupRequired || (is2FaEnabled && isVerificationRequired && !isVerified);
  const contentBlocked = false; // 2FA temporarily disabled

  return (
    <div className="min-h-screen bg-base-200">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-full w-64 bg-base-100 border-r border-base-300 transition-transform duration-200 lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-base-300">
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            <span className="font-semibold text-lg">Admin</span>
          </div>
          <button
            className="lg:hidden btn btn-ghost btn-sm btn-square"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User info */}
        <div className="p-4 border-b border-base-300">
          <div className="text-sm font-medium truncate">{user.displayName}</div>
          <div className="text-xs text-base-content/60 truncate">{user.email}</div>
          <div className="mt-2">
            <span className={cn('badge badge-sm', getRoleBadgeColor(user.systemRole))}>
              {getRoleLabel(user.systemRole)}
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href ||
              (item.href !== '/admin' && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                  isActive
                    ? 'bg-primary text-primary-content'
                    : 'text-base-content/70 hover:bg-base-200 hover:text-base-content'
                )}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar footer */}
        <div className="p-4 border-t border-base-300 space-y-2">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-base-content/70 hover:bg-base-200 hover:text-base-content transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
            Back to App
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: '/' })}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-error hover:bg-error/10 transition-colors w-full"
          >
            <LogOut className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:ml-64">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center h-16 px-4 bg-base-100 border-b border-base-300">
          <button
            className="lg:hidden btn btn-ghost btn-sm btn-square mr-4"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex-1">
            <h1 className="text-lg font-semibold">
              {visibleNavItems.find((item) =>
                pathname === item.href ||
                (item.href !== '/admin' && pathname.startsWith(item.href))
              )?.label || 'Admin'}
            </h1>
          </div>

          {/* Environment indicator */}
          {process.env.NODE_ENV === 'development' && (
            <div className="badge badge-warning badge-sm">DEV</div>
          )}
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-6">
          {contentBlocked ? (
            <div className="flex flex-col items-center justify-center min-h-[50vh]">
              <div className="text-center max-w-md">
                <Shield className="h-12 w-12 mx-auto mb-4 text-primary" />
                <h2 className="text-xl font-semibold mb-2">Security Verification Required</h2>
                <p className="text-base-content/60 mb-4">
                  {isSetupRequired
                    ? 'Please set up two-factor authentication to access admin features.'
                    : 'Your 2FA session has expired. Please verify to continue.'}
                </p>
                <button
                  className="btn btn-primary"
                  onClick={() => isSetupRequired ? setShowSetupModal(true) : setShowVerifyModal(true)}
                >
                  {isSetupRequired ? 'Set Up 2FA' : 'Verify Now'}
                </button>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* 2FA Setup Modal */}
      <TotpSetupModal
        opened={showSetupModal}
        onClose={() => setShowSetupModal(false)}
        onSetupComplete={onSetupComplete}
      />

      {/* 2FA Verify Modal */}
      <TotpVerifyModal
        opened={showVerifyModal}
        onClose={onVerifyCancelled}
        onVerified={onVerified}
        lockedUntil={lockedUntil}
      />
    </div>
  );
}
