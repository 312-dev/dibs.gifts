import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth-options';
import { getORM } from '@/lib/db/orm';
import { User, SystemRole } from '@/entities/user/User.entity';
import { AdminLayoutClient } from './_components/AdminLayoutClient';

export const metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user?.email) {
    redirect('/auth/signin?callbackUrl=/admin');
  }

  // Fetch user with system role
  const orm = await getORM();
  const em = orm.em.fork();
  const user = await em.findOne(User, { email: session.user.email });

  if (!user) {
    redirect('/auth/signin');
  }

  // Check if user has at least SUPPORT role
  const roleHierarchy: Record<SystemRole, number> = {
    [SystemRole.USER]: 0,
    [SystemRole.SUPPORT]: 1,
    [SystemRole.ADMIN]: 2,
    [SystemRole.SUPER_ADMIN]: 3,
  };

  const userRoleLevel = roleHierarchy[user.systemRole || SystemRole.USER];
  const requiredRoleLevel = roleHierarchy[SystemRole.SUPPORT];

  if (userRoleLevel < requiredRoleLevel) {
    redirect('/dashboard');
  }

  // Check if user is suspended
  if (user.suspendedAt) {
    redirect('/dashboard');
  }

  return (
    <AdminLayoutClient
      user={{
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        systemRole: user.systemRole,
      }}
    >
      {children}
    </AdminLayoutClient>
  );
}
